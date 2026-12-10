import { describe, expect, it } from 'vitest';
import {
	activeAfterRemoval,
	clampFear,
	cleanCombatantName,
	latestFight,
	moveInOrder,
	nextTurn,
	parseInitiative,
	queueOrder,
	sortByInitiative,
	tickEffects
} from './initiative';

describe('cleanCombatantName', () => {
	it('trims and validates', () => {
		expect(cleanCombatantName('  Goblin   Chief ')).toBe('Goblin Chief');
		expect(cleanCombatantName('   ')).toBeNull();
		expect(cleanCombatantName('x'.repeat(41))).toBeNull();
	});
});

describe('parseInitiative', () => {
	it('accepts whole numbers in range, empty as 0', () => {
		expect(parseInitiative('')).toBe(0);
		expect(parseInitiative(' 17 ')).toBe(17);
		expect(parseInitiative('-3')).toBe(-3);
		expect(parseInitiative('1.5')).toBeNull();
		expect(parseInitiative('abc')).toBeNull();
		expect(parseInitiative('1000')).toBeNull();
	});
});

describe('sortByInitiative', () => {
	it('sorts high to low and keeps ties in place', () => {
		const list = [
			{ id: 'a', initiative: 5 },
			{ id: 'b', initiative: 12 },
			{ id: 'c', initiative: 5 }
		];
		expect(sortByInitiative(list).map((c) => c.id)).toEqual(['b', 'a', 'c']);
	});
});

describe('nextTurn', () => {
	const order = ['a', 'b', 'c'];
	it('starts with the first combatant', () => {
		expect(nextTurn(order, null, 1)).toEqual({ activeId: 'a', round: 1, newRound: false });
	});
	it('advances within the round', () => {
		expect(nextTurn(order, 'a', 1)).toEqual({ activeId: 'b', round: 1, newRound: false });
	});
	it('wraps into a new round', () => {
		expect(nextTurn(order, 'c', 1)).toEqual({ activeId: 'a', round: 2, newRound: true });
	});
	it('handles an empty or stale order', () => {
		expect(nextTurn([], 'a', 3)).toEqual({ activeId: null, round: 3, newRound: false });
		expect(nextTurn(order, 'gone', 2).activeId).toBe('a');
	});
});

describe('activeAfterRemoval', () => {
	const order = ['a', 'b', 'c'];
	it('keeps the turn when someone else leaves', () => {
		expect(activeAfterRemoval(order, 'c', 'a')).toBe('a');
	});
	it('passes the turn to whoever slides into the slot', () => {
		expect(activeAfterRemoval(order, 'b', 'b')).toBe('c');
		expect(activeAfterRemoval(order, 'c', 'c')).toBe('b');
	});
	it('clears the turn when nobody is left', () => {
		expect(activeAfterRemoval(['a'], 'a', 'a')).toBeNull();
	});
});

describe('moveInOrder', () => {
	it('swaps neighbours and stops at the ends', () => {
		expect(moveInOrder(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
		expect(moveInOrder(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
		expect(moveInOrder(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
		expect(moveInOrder(['a', 'b'], 'x', 1)).toEqual(['a', 'b']);
	});
});

describe('queueOrder', () => {
	it('lists requests oldest first', () => {
		const list = [
			{ id: 'a', queuedAt: 30 },
			{ id: 'b', queuedAt: null },
			{ id: 'c', queuedAt: 10 }
		];
		expect(queueOrder(list).map((c) => c.id)).toEqual(['c', 'a']);
	});
});

describe('tickEffects', () => {
	it('counts down, expires at the last round and leaves open-ended effects alone', () => {
		const result = tickEffects([
			{ id: 'poison', roundsLeft: 3 },
			{ id: 'bless', roundsLeft: 1 },
			{ id: 'curse', roundsLeft: null }
		]);
		expect(result.remaining).toEqual([
			{ id: 'poison', roundsLeft: 2 },
			{ id: 'curse', roundsLeft: null }
		]);
		expect(result.expired).toEqual(['bless']);
	});
});

describe('clampFear', () => {
	it('stays within 0 and the maximum', () => {
		expect(clampFear(-2)).toBe(0);
		expect(clampFear(5.9)).toBe(5);
		expect(clampFear(99)).toBe(24);
	});
});

describe('latestFight', () => {
	it('keeps entries up to the most recent start, newest first', () => {
		const log = [
			{ kind: 'turn' },
			{ kind: 'started' },
			{ kind: 'ended' },
			{ kind: 'turn' },
			{ kind: 'started' }
		];
		expect(latestFight(log)).toEqual([{ kind: 'turn' }, { kind: 'started' }]);
	});

	it('returns everything when no fight start is left in the log', () => {
		expect(latestFight([{ kind: 'turn' }, { kind: 'round' }])).toHaveLength(2);
		expect(latestFight([])).toEqual([]);
	});
});
