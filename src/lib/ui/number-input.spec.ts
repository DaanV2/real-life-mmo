import { describe, expect, it } from 'vitest';
import { stepValue } from './number-input';

describe('stepValue', () => {
	it('adds the step', () => {
		expect(stepValue(2, 1)).toBe(3);
		expect(stepValue(2, -1)).toBe(1);
	});

	it('clamps to min and max', () => {
		expect(stepValue(-5, -1, -5, 10)).toBe(-5);
		expect(stepValue(10, 1, -5, 10)).toBe(10);
	});

	it('starts from min (or 0) when the field is empty', () => {
		expect(stepValue(Number.NaN, 1, 3, 10)).toBe(4);
		expect(stepValue(Number.NaN, -1)).toBe(-1);
	});
});
