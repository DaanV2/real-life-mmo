import { describe, expect, it } from 'vitest';
import { attributeModifier, formatModifier, proficiencyBonus } from './modifiers';

describe('attribute modifiers', () => {
	it('uses floor((score - 10) / 2) for D&D, including negatives', () => {
		const cases: Array<[number, number]> = [
			[1, -5],
			[8, -1],
			[9, -1],
			[10, 0],
			[11, 0],
			[12, 1],
			[15, 2],
			[20, 5],
			[30, 10]
		];
		for (const [score, mod] of cases) expect(attributeModifier('dnd', score)).toBe(mod);
	});

	it('returns the value itself for flat (Daggerheart)', () => {
		expect(attributeModifier('flat', -1)).toBe(-1);
		expect(attributeModifier('flat', 0)).toBe(0);
		expect(attributeModifier('flat', 2)).toBe(2);
	});

	it('returns null when the template shows no modifier', () => {
		expect(attributeModifier('none', 14)).toBeNull();
	});
});

describe('proficiency bonus', () => {
	it('follows the D&D level table', () => {
		const cases: Array<[number, number]> = [
			[1, 2],
			[4, 2],
			[5, 3],
			[8, 3],
			[9, 4],
			[13, 5],
			[16, 5],
			[17, 6],
			[20, 6]
		];
		for (const [level, bonus] of cases) expect(proficiencyBonus('dnd', level)).toBe(bonus);
	});

	it('clamps out-of-range levels', () => {
		expect(proficiencyBonus('dnd', 0)).toBe(2);
		expect(proficiencyBonus('dnd', 25)).toBe(6);
	});

	it('returns null when the template has none', () => {
		expect(proficiencyBonus('none', 5)).toBeNull();
	});
});

describe('formatModifier', () => {
	it('adds an explicit plus sign', () => {
		expect(formatModifier(2)).toBe('+2');
		expect(formatModifier(0)).toBe('0');
		expect(formatModifier(-1)).toBe('-1');
	});
});
