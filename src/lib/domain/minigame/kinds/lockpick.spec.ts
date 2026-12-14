import { describe, expect, it } from 'vitest';
import { hitsPin, lockpickPins, markerPosition } from './lockpick';

describe('lockpickPins', () => {
	it('builds the same lock from the same seed', () => {
		expect(lockpickPins('normal', 9)).toEqual(lockpickPins('normal', 9));
		expect(lockpickPins('normal', 9)).not.toEqual(lockpickPins('normal', 10));
	});

	it('makes harder locks with more pins and smaller sweet spots', () => {
		const easy = lockpickPins('easy', 1);
		const hard = lockpickPins('hard', 1);
		expect(hard.length).toBeGreaterThan(easy.length);
		expect(hard[0].width).toBeLessThan(easy[0].width);
	});

	it('keeps every sweet spot on the track, away from the ends', () => {
		for (let seed = 0; seed < 200; seed++) {
			for (const pin of lockpickPins('easy', seed)) {
				expect(pin.center - pin.width / 2).toBeGreaterThan(0);
				expect(pin.center + pin.width / 2).toBeLessThan(1);
			}
		}
	});
});

describe('markerPosition', () => {
	it('goes across and back once per period', () => {
		expect(markerPosition(0, 1000)).toBe(0);
		expect(markerPosition(250, 1000)).toBe(0.5);
		expect(markerPosition(500, 1000)).toBe(1);
		expect(markerPosition(750, 1000)).toBe(0.5);
		expect(markerPosition(1000, 1000)).toBe(0);
	});
});

describe('hitsPin', () => {
	const pin = { center: 0.5, width: 0.2, periodMs: 1000 };
	it('hits inside the sweet spot, edges included', () => {
		expect(hitsPin(0.5, pin)).toBe(true);
		expect(hitsPin(0.4, pin)).toBe(true);
		expect(hitsPin(0.6, pin)).toBe(true);
	});

	it('misses outside it', () => {
		expect(hitsPin(0.39, pin)).toBe(false);
		expect(hitsPin(0.9, pin)).toBe(false);
	});
});
