import { describe, expect, it } from 'vitest';
import { defaultSheet, parseSheet, type FormReader } from './character';
import { DAGGERHEART, DND5E } from './templates/builtin';

/** FormReader over a plain object; arrays become repeated fields. */
function form(fields: Record<string, string | string[]>): FormReader {
	return {
		get: (name) => {
			const value = fields[name];
			return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
		},
		getAll: (name) => {
			const value = fields[name];
			return value === undefined ? [] : Array.isArray(value) ? value : [value];
		}
	};
}

const validDaggerheart = {
	species: ' Faun ',
	class: 'Ranger',
	level: '1',
	'attr.agility': '2',
	'attr.strength': '-1',
	'attr.finesse': '1',
	'attr.instinct': '1',
	'attr.presence': '0',
	'attr.knowledge': '0',
	'res.hp': '6',
	'res.stress': '6',
	'res.hope': '2',
	'res.armor': '3',
	'stat.evasion': '12',
	'stat.threshold_major': '7',
	'stat.threshold_severe': '14',
	'stat.proficiency': '1'
};

describe('defaultSheet', () => {
	it('uses the template defaults and starts resources full', () => {
		const sheet = defaultSheet(DND5E);
		expect(sheet.attributes).toEqual({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
		expect(sheet.resources.hp).toEqual({ current: 10, max: 10 });
		expect(sheet.stats.ac).toBe(10);
		expect(sheet.level).toBe(1);
	});
});

describe('parseSheet', () => {
	it('parses a complete Daggerheart sheet', () => {
		const result = parseSheet(DAGGERHEART, form(validDaggerheart));
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.species).toBe('Faun');
		expect(result.value.attributes.strength).toBe(-1);
		expect(result.value.resources.hope).toEqual({ current: 2, max: 2 });
		// Stress fills up from 0.
		expect(result.value.resources.stress).toEqual({ current: 0, max: 6 });
		expect(result.value.stats.evasion).toBe(12);
		expect(result.value.abilities).toEqual([]);
	});

	it('requires species and class and checks ranges', () => {
		const result = parseSheet(
			DND5E,
			form({ species: '', class: 'x'.repeat(41), level: '21', 'attr.str': '31', 'attr.dex': 'ten' })
		);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.errors).toMatchObject({
			species: 'required',
			class: 'too_long',
			level: 'out_of_range',
			'attr.str': 'out_of_range',
			'attr.dex': 'not_a_number',
			'res.hp': 'not_a_number'
		});
	});

	it('keeps filled ability rows, skips empty ones and requires a name', () => {
		const result = parseSheet(
			DAGGERHEART,
			form({
				...validDaggerheart,
				'ability.name': ['Hunter’s Mark', '', ''],
				'ability.cost': ['1 Hope', '', '2 Stress'],
				'ability.range': ['Far', '', ''],
				'ability.description': ['Mark a target.', '', '']
			})
		);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.errors).toEqual({ 'ability.2.name': 'required' });
	});

	it('limits the number of abilities', () => {
		const names = Array.from({ length: 21 }, (_, i) => `Skill ${i}`);
		const result = parseSheet(DAGGERHEART, form({ ...validDaggerheart, 'ability.name': names }));
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.errors.abilities).toBe('too_many');
	});
});
