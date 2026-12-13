// Combat rules: turn order, rounds, spotlight queue and effect countdowns.
// Pure so they can be unit tested; the database work lives in src/lib/server/combat.ts.

export const INITIATIVE_MODES = ['ordered', 'spotlight'] as const;
export type InitiativeMode = (typeof INITIATIVE_MODES)[number];

export const COMBATANT_NAME_MAX = 40;
export const INITIATIVE_MIN = -99;
export const INITIATIVE_MAX = 999;
export const FEAR_MAX = 24;
/** Combat log rows kept per campaign. */
export const LOG_KEEP = 200;

export type CombatError = 'combat_name' | 'combat_initiative' | 'combat_invalid';

export function isInitiativeMode(value: string): value is InitiativeMode {
	return (INITIATIVE_MODES as readonly string[]).includes(value);
}

/** NPC name: trimmed, single spaces, 1-40 characters. */
export function cleanCombatantName(raw: string): string | null {
	const name = raw.trim().replace(/\s+/g, ' ');
	return name.length > 0 && name.length <= COMBATANT_NAME_MAX ? name : null;
}

/** Initiative value from a form field; empty means 0. Null when it isn't a whole number in range. */
export function parseInitiative(raw: string): number | null {
	const text = raw.trim();
	if (text === '') return 0;
	if (!/^-?\d+$/.test(text)) return null;
	const value = Number(text);
	return value >= INITIATIVE_MIN && value <= INITIATIVE_MAX ? value : null;
}

/** Highest initiative first. Stable: equal values keep their current (manual) order. */
export function sortByInitiative<T extends { initiative: number }>(list: readonly T[]): T[] {
	return list
		.map((item, index) => ({ item, index }))
		.sort((a, b) => b.item.initiative - a.item.initiative || a.index - b.index)
		.map(({ item }) => item);
}

export interface TurnState {
	activeId: string | null;
	round: number;
	/** True when the order went around, so a new round started (effects tick). */
	newRound: boolean;
}

/** Moves the turn to the next combatant; wrapping past the last one starts a new round. */
export function nextTurn(
	order: readonly string[],
	activeId: string | null,
	round: number
): TurnState {
	if (order.length === 0) return { activeId: null, round, newRound: false };
	const index = activeId === null ? -1 : order.indexOf(activeId);
	if (index === -1) return { activeId: order[0], round, newRound: false };
	if (index + 1 < order.length) return { activeId: order[index + 1], round, newRound: false };
	return { activeId: order[0], round: round + 1, newRound: true };
}

/** Who holds the turn after `removedId` leaves; `order` is the list before removal. */
export function activeAfterRemoval(
	order: readonly string[],
	removedId: string,
	activeId: string | null
): string | null {
	const remaining = order.filter((id) => id !== removedId);
	if (activeId !== removedId) return remaining.length > 0 ? activeId : null;
	if (remaining.length === 0) return null;
	const index = order.indexOf(removedId);
	return remaining[Math.min(index, remaining.length - 1)];
}

/** Swaps an id with its neighbour; unchanged at the ends or when the id is unknown. */
export function moveInOrder(order: readonly string[], id: string, direction: -1 | 1): string[] {
	const index = order.indexOf(id);
	const target = index + direction;
	const result = [...order];
	if (index === -1 || target < 0 || target >= order.length) return result;
	[result[index], result[target]] = [result[target], result[index]];
	return result;
}

/** Spotlight requests, oldest first. */
export function queueOrder<T extends { queuedAt: number | null }>(list: readonly T[]) {
	return list
		.filter((c): c is T & { queuedAt: number } => c.queuedAt !== null)
		.sort((a, b) => a.queuedAt - b.queuedAt);
}

export interface EffectTick {
	/** Effects that stay, with their new rounds left. */
	remaining: Array<{ id: string; roundsLeft: number | null }>;
	/** Effects that ran out this round. */
	expired: string[];
}

/** One round passes: effects with rounds left lose one and expire at 0; open-ended ones stay. */
export function tickEffects(
	effects: ReadonlyArray<{ id: string; roundsLeft: number | null }>
): EffectTick {
	const result: EffectTick = { remaining: [], expired: [] };
	for (const effect of effects) {
		if (effect.roundsLeft === null) {
			result.remaining.push({ id: effect.id, roundsLeft: null });
		} else if (effect.roundsLeft <= 1) {
			result.expired.push(effect.id);
		} else {
			result.remaining.push({ id: effect.id, roundsLeft: effect.roundsLeft - 1 });
		}
	}
	return result;
}

export function clampFear(value: number): number {
	return Math.min(FEAR_MAX, Math.max(0, Math.trunc(value)));
}

export const LOG_KINDS = [
	'started',
	'ended',
	'round',
	'turn',
	'spotlight',
	'joined',
	'left',
	'fear',
	'effect_expired'
] as const;
export type LogKind = (typeof LOG_KINDS)[number];
export type LogData = Record<string, string | number>;

export interface CombatantView {
	id: string;
	/** Player user id for characters, null for NPCs. */
	userId: string | null;
	name: string;
	portrait: string | null;
	initiative: number;
	/** When the player raised their hand for the spotlight (ms since epoch), or null. */
	queuedAt: number | null;
}

export interface LogEntry {
	id: number;
	kind: string;
	data: LogData;
	createdAt: number;
}

/**
 * The entries of the current (or last) fight from a newest-first log: everything up to and
 * including its start. Without a start entry (older rows were trimmed) the whole log is returned.
 */
export function latestFight<T extends { kind: string }>(log: readonly T[]): T[] {
	const start = log.findIndex((entry) => entry.kind === 'started');
	return start === -1 ? [...log] : log.slice(0, start + 1);
}
