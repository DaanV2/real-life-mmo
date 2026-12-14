import { describe, expect, it } from 'vitest';
import {
	MINIGAMES,
	MINIGAME_KINDS,
	isMinigameKind,
	paramSpecsFor,
	parseMinigameRequest
} from './registry';

const reader = (values: Record<string, string>) => (key: string) => values[key] ?? null;

describe('parseMinigameRequest', () => {
	it('fills in the common settings and the game’s own', () => {
		expect(parseMinigameRequest('lockpick', reader({ difficulty: 'hard', picks: '5' }))).toEqual({
			ok: true,
			value: { kind: 'lockpick', params: { difficulty: 'hard', timeLimit: 0, picks: 5 } }
		});
	});

	it('rejects unknown games and bad settings', () => {
		expect(parseMinigameRequest('toString', reader({}))).toEqual({
			ok: false,
			error: 'minigame_kind'
		});
		expect(parseMinigameRequest('lockpick', reader({ timeLimit: '9999' }))).toEqual({
			ok: false,
			error: 'minigame_param'
		});
	});
});

describe('the registry', () => {
	it('only knows its own games', () => {
		expect(isMinigameKind('lockpick')).toBe(true);
		expect(isMinigameKind('constructor')).toBe(false);
	});

	it('gives every setting of a game a unique key', () => {
		for (const kind of MINIGAME_KINDS) {
			const keys = paramSpecsFor(kind).map((spec) => spec.key);
			expect(new Set(keys).size, kind).toBe(keys.length);
			expect(MINIGAMES[kind].name(), kind).not.toBe('');
		}
	});
});
