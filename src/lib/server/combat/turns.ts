import { eq, inArray } from 'drizzle-orm';
import { clampFear, nextTurn, queueOrder, tickEffects } from '#lib/domain/combat/initiative.ts';
import { getDb, type DbExecutor } from '../db';
import { characterEffects, combatants, encounters, statusEffects } from '../db/schema';
import { emit } from '../events';
import { log } from './log';
import { announce, displayName, orderedRows, runningEncounter } from './shared';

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
