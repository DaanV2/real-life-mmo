import { and, asc, desc, eq, isNotNull } from 'drizzle-orm';
import {
	activeAfterRemoval,
	moveInOrder,
	sortByInitiative,
	type CombatantView,
	type InitiativeMode,
	type LogEntry
} from '#lib/domain/combat/initiative.ts';
import { getDb } from '../db';
import { characters, combatants, combatLog, encounters, users } from '../db/schema';
import { uploadUrl } from '../uploads';
import { log } from './log';
import {
	announce,
	displayName,
	findEncounter,
	orderedRows,
	runningEncounter,
	writeOrder
} from './shared';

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
