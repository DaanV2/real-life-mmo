import { and, asc, desc, eq, inArray, isNotNull, lte } from 'drizzle-orm';
import {
	activeAfterRemoval,
	clampFear,
	LOG_KEEP,
	moveInOrder,
	nextTurn,
	queueOrder,
	sortByInitiative,
	tickEffects,
	type CombatantView,
	type InitiativeMode,
	type LogEntry,
	type LogData,
	type LogKind
} from '#lib/initiative.ts';
import { getDb, type DbExecutor } from './db';
import {
	characterEffects,
	characters,
	combatants,
	combatLog,
	encounters,
	statusEffects,
	users
} from './db/schema';
import { emit } from './events';
import { uploadUrl } from './uploads';

export interface CombatState {
	/** False when no fight is running (the order below is then empty). */
	active: boolean;
	mode: InitiativeMode | null;
	round: number;
	activeCombatantId: string | null;
	fear: number;
	combatants: CombatantView[];
	log: LogEntry[];
}

const LOG_SHOWN = 40;

function findEncounter(db: DbExecutor, campaignId: string) {
	return db.select().from(encounters).where(eq(encounters.campaignId, campaignId)).get();
}

function runningEncounter(db: DbExecutor, campaignId: string) {
	const encounter = findEncounter(db, campaignId);
	return encounter?.active ? encounter : undefined;
}

function orderedRows(db: DbExecutor, encounterId: string) {
	return db
		.select({
			id: combatants.id,
			userId: combatants.userId,
			name: combatants.name,
			initiative: combatants.initiative,
			queuedAt: combatants.queuedAt
		})
		.from(combatants)
		.where(eq(combatants.encounterId, encounterId))
		.orderBy(asc(combatants.position), asc(combatants.id))
		.all();
}

function writeOrder(db: DbExecutor, ids: string[]): void {
	ids.forEach((id, position) => {
		db.update(combatants).set({ position }).where(eq(combatants.id, id)).run();
	});
}

function log(db: DbExecutor, campaignId: string, kind: LogKind, data: LogData = {}): void {
	db.insert(combatLog).values({ campaignId, kind, data }).run();
	const old = db
		.select({ id: combatLog.id })
		.from(combatLog)
		.where(eq(combatLog.campaignId, campaignId))
		.orderBy(desc(combatLog.id))
		.limit(1)
		.offset(LOG_KEEP)
		.get();
	if (old) {
		db.delete(combatLog)
			.where(and(eq(combatLog.campaignId, campaignId), lte(combatLog.id, old.id)))
			.run();
	}
}

function announce(campaignId: string): void {
	emit({ type: 'initiative.updated', campaignId, userId: '' });
}

function displayName(db: DbExecutor, row: { userId: string | null; name: string }): string {
	if (!row.userId) return row.name;
	return (
		db.select({ name: users.displayName }).from(users).where(eq(users.id, row.userId)).get()
			?.name ?? row.name
	);
}

/** The whole combat picture: order, round, Fear and the latest log lines. */
export function getCombatState(campaignId: string): CombatState {
	const db = getDb();
	const encounter = findEncounter(db, campaignId);
	const logRows = db
		.select()
		.from(combatLog)
		.where(eq(combatLog.campaignId, campaignId))
		.orderBy(desc(combatLog.id))
		.limit(LOG_SHOWN)
		.all()
		.map((row) => ({
			id: row.id,
			kind: row.kind,
			data: row.data,
			createdAt: row.createdAt.getTime()
		}));
	if (!encounter || !encounter.active) {
		return {
			active: false,
			mode: null,
			round: 1,
			activeCombatantId: null,
			fear: encounter?.fear ?? 0,
			combatants: [],
			log: logRows
		};
	}
	const rows = db
		.select({
			id: combatants.id,
			userId: combatants.userId,
			npcName: combatants.name,
			characterName: users.displayName,
			portrait: characters.portrait,
			initiative: combatants.initiative,
			queuedAt: combatants.queuedAt
		})
		.from(combatants)
		.leftJoin(users, eq(users.id, combatants.userId))
		.leftJoin(characters, eq(characters.userId, combatants.userId))
		.where(eq(combatants.encounterId, encounter.id))
		.orderBy(asc(combatants.position), asc(combatants.id))
		.all();
	return {
		active: true,
		mode: encounter.mode,
		round: encounter.round,
		activeCombatantId: encounter.activeCombatantId,
		fear: encounter.fear,
		combatants: rows.map((row) => ({
			id: row.id,
			userId: row.userId,
			name: row.userId ? (row.characterName ?? row.npcName) : row.npcName,
			portrait: row.portrait ? uploadUrl('portraits', row.portrait) : null,
			initiative: row.initiative,
			queuedAt: row.queuedAt
		})),
		log: logRows
	};
}

/** Finished characters not yet in the running fight, for the GM's "add" list. */
export function listAddableCharacters(campaignId: string): Array<{ userId: string; name: string }> {
	const db = getDb();
	const encounter = runningEncounter(db, campaignId);
	const inFight = encounter
		? new Set(orderedRows(db, encounter.id).map((row) => row.userId))
		: new Set<string | null>();
	return db
		.select({ userId: users.id, name: users.displayName })
		.from(users)
		.innerJoin(characters, eq(characters.userId, users.id))
		.where(
			and(
				eq(users.campaignId, campaignId),
				eq(users.role, 'player'),
				isNotNull(characters.completedAt)
			)
		)
		.orderBy(asc(users.displayName))
		.all()
		.filter((row) => !inFight.has(row.userId));
}

/** Starts a fight with every finished character in it (replacing any running one). */
export function startEncounter(campaignId: string, mode: InitiativeMode): void {
	getDb().transaction((tx) => {
		const existing = findEncounter(tx, campaignId);
		const encounter = existing
			? tx
					.update(encounters)
					.set({ mode, active: true, round: 1, activeCombatantId: null })
					.where(eq(encounters.id, existing.id))
					.returning()
					.get()
			: tx.insert(encounters).values({ campaignId, mode, active: true }).returning().get();
		tx.delete(combatants).where(eq(combatants.encounterId, encounter.id)).run();
		const party = tx
			.select({ userId: users.id })
			.from(users)
			.innerJoin(characters, eq(characters.userId, users.id))
			.where(
				and(
					eq(users.campaignId, campaignId),
					eq(users.role, 'player'),
					isNotNull(characters.completedAt)
				)
			)
			.orderBy(asc(users.displayName))
			.all();
		party.forEach((member, position) => {
			tx.insert(combatants)
				.values({ encounterId: encounter.id, userId: member.userId, position })
				.run();
		});
		log(tx, campaignId, 'started', { mode });
	});
	announce(campaignId);
}

export function endEncounter(campaignId: string): boolean {
	const ended = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter) return false;
		tx.update(encounters)
			.set({ active: false, activeCombatantId: null, round: 1 })
			.where(eq(encounters.id, encounter.id))
			.run();
		tx.delete(combatants).where(eq(combatants.encounterId, encounter.id)).run();
		log(tx, campaignId, 'ended', { rounds: encounter.round });
		return true;
	});
	if (ended) announce(campaignId);
	return ended;
}

/** Adds an NPC (`npcName`) or a character (`userId`). False when there is no fight or no such person. */
export function addCombatant(
	campaignId: string,
	who: { npcName: string } | { userId: string },
	initiative: number
): boolean {
	const added = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter) return false;
		const rows = orderedRows(tx, encounter.id);
		let name: string;
		if ('userId' in who) {
			const user = tx
				.select({ name: users.displayName })
				.from(users)
				.innerJoin(characters, eq(characters.userId, users.id))
				.where(
					and(
						eq(users.id, who.userId),
						eq(users.campaignId, campaignId),
						eq(users.role, 'player'),
						isNotNull(characters.completedAt)
					)
				)
				.get();
			if (!user || rows.some((row) => row.userId === who.userId)) return false;
			name = user.name;
		} else {
			name = who.npcName;
		}
		const created = tx
			.insert(combatants)
			.values({
				encounterId: encounter.id,
				userId: 'userId' in who ? who.userId : null,
				name: 'userId' in who ? '' : name,
				initiative,
				position: rows.length
			})
			.returning({ id: combatants.id })
			.get();
		const withNew = [...rows, { ...created, initiative }];
		writeOrder(
			tx,
			sortByInitiative(withNew.map((row) => ({ id: row.id, initiative: row.initiative }))).map(
				(row) => row.id
			)
		);
		log(tx, campaignId, 'joined', { name });
		return true;
	});
	if (added) announce(campaignId);
	return added;
}

export function removeCombatant(campaignId: string, combatantId: string): boolean {
	const removed = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter) return false;
		const rows = orderedRows(tx, encounter.id);
		const row = rows.find((r) => r.id === combatantId);
		if (!row) return false;
		const next = activeAfterRemoval(
			rows.map((r) => r.id),
			combatantId,
			encounter.activeCombatantId
		);
		const name = displayName(tx, row);
		tx.delete(combatants).where(eq(combatants.id, combatantId)).run();
		tx.update(encounters)
			.set({ activeCombatantId: next })
			.where(eq(encounters.id, encounter.id))
			.run();
		log(tx, campaignId, 'left', { name });
		return true;
	});
	if (removed) announce(campaignId);
	return removed;
}

/** Sets a combatant's initiative and re-sorts the order (ties keep their manual order). */
export function setInitiative(
	campaignId: string,
	combatantId: string,
	initiative: number
): boolean {
	const changed = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter) return false;
		const rows = orderedRows(tx, encounter.id);
		if (!rows.some((r) => r.id === combatantId)) return false;
		tx.update(combatants).set({ initiative }).where(eq(combatants.id, combatantId)).run();
		const updated = rows.map((r) => (r.id === combatantId ? { ...r, initiative } : r));
		writeOrder(
			tx,
			sortByInitiative(updated).map((r) => r.id)
		);
		return true;
	});
	if (changed) announce(campaignId);
	return changed;
}

export function moveCombatant(campaignId: string, combatantId: string, direction: -1 | 1): boolean {
	const moved = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter) return false;
		const ids = orderedRows(tx, encounter.id).map((r) => r.id);
		if (!ids.includes(combatantId)) return false;
		writeOrder(tx, moveInOrder(ids, combatantId, direction));
		return true;
	});
	if (moved) announce(campaignId);
	return moved;
}

interface RoundTick {
	touched: string[];
	expired: string[];
}

/**
 * One round passes: effects on every character in the fight lose a round, expired ones are
 * removed. Returns the characters whose effects changed, to be announced after the commit.
 */
function tickRound(
	tx: DbExecutor,
	campaignId: string,
	rows: Array<{ userId: string | null }>
): RoundTick {
	const touched: string[] = [];
	const expired: string[] = [];
	for (const row of rows) {
		if (!row.userId) continue;
		const effects = tx
			.select({
				id: characterEffects.id,
				roundsLeft: characterEffects.roundsLeft,
				name: statusEffects.name
			})
			.from(characterEffects)
			.innerJoin(statusEffects, eq(statusEffects.id, characterEffects.effectId))
			.where(eq(characterEffects.userId, row.userId))
			.all();
		const counting = effects.filter((e) => e.roundsLeft !== null);
		if (counting.length === 0) continue;
		const tick = tickEffects(counting);
		for (const remaining of tick.remaining) {
			tx.update(characterEffects)
				.set({ roundsLeft: remaining.roundsLeft })
				.where(eq(characterEffects.id, remaining.id))
				.run();
		}
		if (tick.expired.length > 0) {
			tx.delete(characterEffects).where(inArray(characterEffects.id, tick.expired)).run();
			const character = displayName(tx, { userId: row.userId, name: '' });
			for (const id of tick.expired) {
				const effect = counting.find((e) => e.id === id)!;
				log(tx, campaignId, 'effect_expired', { name: character, effect: effect.name });
			}
			expired.push(row.userId);
		}
		touched.push(row.userId);
	}
	return { touched, expired };
}

function announceRound(campaignId: string, tick: RoundTick): void {
	for (const userId of tick.touched) emit({ type: 'character.updated', campaignId, userId });
	for (const userId of tick.expired) emit({ type: 'effect.expired', campaignId, userId });
	announce(campaignId);
}

/** Ordered mode: passes the turn on; going around starts a new round and ticks effects. */
export function advanceTurn(campaignId: string): boolean {
	const ticked: { tick?: RoundTick } = {};
	const advanced = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter || encounter.mode !== 'ordered') return false;
		const rows = orderedRows(tx, encounter.id);
		if (rows.length === 0) return false;
		const turn = nextTurn(
			rows.map((r) => r.id),
			encounter.activeCombatantId,
			encounter.round
		);
		tx.update(encounters)
			.set({ activeCombatantId: turn.activeId, round: turn.round })
			.where(eq(encounters.id, encounter.id))
			.run();
		if (turn.newRound) {
			ticked.tick = tickRound(tx, campaignId, rows);
			log(tx, campaignId, 'round', { round: turn.round });
		}
		const holder = rows.find((r) => r.id === turn.activeId);
		if (holder) log(tx, campaignId, 'turn', { name: displayName(tx, holder) });
		return true;
	});
	if (advanced) {
		if (ticked.tick) announceRound(campaignId, ticked.tick);
		else announce(campaignId);
	}
	return advanced;
}

/** Spotlight mode: the GM closes the round (effects tick, nobody holds the spotlight). */
export function advanceRound(campaignId: string): boolean {
	const ticked: { tick?: RoundTick } = {};
	const advanced = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter || encounter.mode !== 'spotlight') return false;
		const rows = orderedRows(tx, encounter.id);
		const round = encounter.round + 1;
		tx.update(encounters)
			.set({ round, activeCombatantId: null })
			.where(eq(encounters.id, encounter.id))
			.run();
		ticked.tick = tickRound(tx, campaignId, rows);
		log(tx, campaignId, 'round', { round });
		return true;
	});
	if (advanced && ticked.tick) announceRound(campaignId, ticked.tick);
	return advanced;
}

/** Spotlight mode: hands the spotlight to a combatant (and clears their raised hand). */
export function giveSpotlight(campaignId: string, combatantId: string): boolean {
	const given = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter || encounter.mode !== 'spotlight') return false;
		const row = orderedRows(tx, encounter.id).find((r) => r.id === combatantId);
		if (!row) return false;
		tx.update(encounters)
			.set({ activeCombatantId: combatantId })
			.where(eq(encounters.id, encounter.id))
			.run();
		tx.update(combatants).set({ queuedAt: null }).where(eq(combatants.id, combatantId)).run();
		log(tx, campaignId, 'spotlight', { name: displayName(tx, row) });
		return true;
	});
	if (given) announce(campaignId);
	return given;
}

/** Spotlight mode: the oldest raised hand gets the spotlight. */
export function spotlightNextInQueue(campaignId: string): boolean {
	const db = getDb();
	const encounter = runningEncounter(db, campaignId);
	if (!encounter) return false;
	const first = queueOrder(orderedRows(db, encounter.id))[0];
	return first ? giveSpotlight(campaignId, first.id) : false;
}

/** A player raises (or lowers) their hand for the spotlight. */
export function toggleQueued(campaignId: string, userId: string): boolean {
	const changed = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter || encounter.mode !== 'spotlight') return false;
		const row = orderedRows(tx, encounter.id).find((r) => r.userId === userId);
		if (!row) return false;
		tx.update(combatants)
			.set({ queuedAt: row.queuedAt === null ? Date.now() : null })
			.where(eq(combatants.id, row.id))
			.run();
		return true;
	});
	if (changed) announce(campaignId);
	return changed;
}

/** GM Fear tracker, in either mode (it is only shown in spotlight fights). */
export function adjustFear(campaignId: string, delta: number): boolean {
	const changed = getDb().transaction((tx) => {
		const encounter = runningEncounter(tx, campaignId);
		if (!encounter) return false;
		const fear = clampFear(encounter.fear + delta);
		if (fear === encounter.fear) return true;
		tx.update(encounters).set({ fear }).where(eq(encounters.id, encounter.id)).run();
		log(tx, campaignId, 'fear', { from: encounter.fear, to: fear });
		return true;
	});
	if (changed) announce(campaignId);
	return changed;
}
