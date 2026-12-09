import { describe, expect, it } from 'vitest';
import { barPercent, clampPips } from './bar';

describe('barPercent', () => {
	it('computes and clamps the fill', () => {
		expect(barPercent(5, 10)).toBe(50);
		expect(barPercent(-3, 10)).toBe(0);
		expect(barPercent(15, 10)).toBe(100);
	});

	it('handles invalid maxima', () => {
		expect(barPercent(5, 0)).toBe(0);
		expect(barPercent(Number.NaN, 10)).toBe(0);
	});
});

describe('clampPips', () => {
	it('clamps to [0, max]', () => {
		expect(clampPips(3, 6)).toBe(3);
		expect(clampPips(9, 6)).toBe(6);
		expect(clampPips(-1, 6)).toBe(0);
		expect(clampPips(2, 0)).toBe(0);
	});
});
