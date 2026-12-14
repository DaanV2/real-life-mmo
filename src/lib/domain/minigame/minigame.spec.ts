import { describe, expect, it } from 'vitest';
import {
	SCORE_MAX,
	createRng,
	formatClock,
	isFinished,
	parseMinigameResult,
	randomInt,
	secondsLeft
} from './minigame';

describe('parseMinigameResult', () => {
	it('accepts a success or failure with an optional whole score', () => {
		expect(parseMinigameResult('success', '')).toEqual({ ok: true, value: { outcome: 'success' } });
		expect(parseMinigameResult('failure', '3')).toEqual({
			ok: true,
			value: { outcome: 'failure', score: 3 }
		});
	});

	it('rejects other outcomes and bad scores', () => {
		for (const [outcome, score] of [
			['pending', ''],
			['cancelled', ''],
			['success', '-1'],
			['success', '1.5'],
			['success', 'lots'],
			['success', String(SCORE_MAX + 1)]
		]) {
			expect(parseMinigameResult(outcome, score).ok).toBe(false);
		}
	});
});

describe('countdown', () => {
	it('counts whole seconds down to zero', () => {
		expect(secondsLeft(30, 1000, 1000)).toBe(30);
		expect(secondsLeft(30, 1000, 1500)).toBe(30);
		expect(secondsLeft(30, 1000, 2000)).toBe(29);
		expect(secondsLeft(30, 1000, 99_000)).toBe(0);
	});

	it('has no clock without a time limit', () => {
		expect(secondsLeft(0, 0, 5000)).toBeNull();
	});

	it('formats minutes and seconds', () => {
		expect(formatClock(0)).toBe('0:00');
		expect(formatClock(65)).toBe('1:05');
		expect(formatClock(600)).toBe('10:00');
	});
});

describe('createRng', () => {
	it('repeats for the same seed and differs for another', () => {
		const a = createRng(42);
		const b = createRng(42);
		const c = createRng(43);
		const first = [a(), a(), a()];
		expect([b(), b(), b()]).toEqual(first);
		expect([c(), c(), c()]).not.toEqual(first);
	});

	it('stays in [0, 1) and gives whole numbers in range', () => {
		const rng = createRng(7);
		for (let i = 0; i < 500; i++) {
			const n = rng();
			expect(n >= 0 && n < 1).toBe(true);
			const k = randomInt(rng, 2, 4);
			expect([2, 3, 4]).toContain(k);
		}
	});
});

it('treats only success and failure as finished', () => {
	expect(isFinished('success')).toBe(true);
	expect(isFinished('failure')).toBe(true);
	expect(isFinished('pending')).toBe(false);
	expect(isFinished('cancelled')).toBe(false);
});
