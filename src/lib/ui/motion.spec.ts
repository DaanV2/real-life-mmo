import { describe, expect, it } from 'vitest';
import { edgeStyle, popStyle, stepEase } from './motion';

describe('stepEase', () => {
	it('moves in discrete steps from 0 to 1', () => {
		expect(stepEase(0)).toBe(0);
		expect(stepEase(1)).toBe(1);
		const values = new Set([0, 0.1, 0.3, 0.5, 0.7, 0.9, 1].map((t) => stepEase(t)));
		expect(values.size).toBeLessThanOrEqual(5);
	});

	it('is monotonic and clamped', () => {
		let last = 0;
		for (let t = 0; t <= 1; t += 0.05) {
			const v = stepEase(t);
			expect(v).toBeGreaterThanOrEqual(last);
			expect(v).toBeLessThanOrEqual(1);
			last = v;
		}
		expect(stepEase(Number.NaN)).toBe(1);
	});
});

describe('edgeStyle', () => {
	it('rests in place when shown and sits off the edge when hidden', () => {
		expect(edgeStyle(1, -6, 0)).toBe('opacity: 1; transform: translate(0cqw, 0cqw);');
		expect(edgeStyle(0, -6, 2)).toBe('opacity: 0; transform: translate(-6cqw, 2cqw);');
	});
});

describe('popStyle', () => {
	it('ends fully visible at full size', () => {
		expect(popStyle(1)).toBe('opacity: 1; transform: scale(1);');
		expect(popStyle(0)).toContain('opacity: 0');
	});
});
