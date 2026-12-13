import { describe, expect, it } from 'vitest';
import { flashFor, partyFlashes } from './display';

describe('flashFor', () => {
	it('flashes damage and healing', () => {
		expect(flashFor(10, 7)).toBe('damage');
		expect(flashFor(7, 10)).toBe('heal');
	});

	it('stays quiet for the first value and for no change', () => {
		expect(flashFor(undefined, 10)).toBeNull();
		expect(flashFor(10, 10)).toBeNull();
	});
});

describe('partyFlashes', () => {
	it('reports only the characters whose value moved', () => {
		expect(partyFlashes({ a: 10, b: 5, c: 3 }, { a: 8, b: 5, c: 4, d: 9 })).toEqual({
			a: 'damage',
			c: 'heal'
		});
	});
});
