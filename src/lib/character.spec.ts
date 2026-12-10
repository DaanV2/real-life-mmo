import { describe, expect, it } from 'vitest';
import {
	adjustResource,
	defaultSheet,
	parseEffect,
	parseSheet,
	parseSheetEdit,
	type FormReader
} from './character';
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

describe('adjustResource', () => {
	it('stays within 0 and max', () => {
		expect(adjustResource({ current: 5, max: 8 }, 5)).toEqual({ current: 8, max: 8 });
		expect(adjustResource({ current: 2, max: 8 }, -5)).toEqual({ current: 0, max: 8 });
		expect(adjustResource({ current: 2, max: 8 }, 1)).toEqual({ current: 3, max: 8 });
	});
});

describe('parseSheetEdit', () => {
	const template = DND5E;
	const base = () => {
		const sheet = defaultSheet(template);
		const fields: Record<string, string> = { species: 'Elf', class: 'Rogue', level: '3' };
		for (const a of template.attributes) fields[`attr.${a.key}`] = String(a.default);
		for (const s of template.stats) fields[`stat.${s.key}`] = String(s.default);
		for (const r of template.resources) {
			fields[`res.${r.key}`] = String(sheet.resources[r.key].max);
			fields[`res.${r.key}.current`] = '1';
		}
		return fields;
	};

	it('keeps current values instead of resetting them', () => {
		const result = parseSheetEdit(template, form(base()));
		expect(result.ok).toBe(true);
		if (result.ok) {
			for (const r of template.resources) expect(result.value.resources[r.key].current).toBe(1);
		}
	});

	it('clamps current to a lowered max', () => {
		const fields = base();
		const key = template.resources[0].key;
		fields[`res.${key}`] = '0';
		const result = parseSheetEdit(template, form(fields));
		expect(result.ok && result.value.resources[key]).toEqual({ current: 0, max: 0 });
	});

	it('reports a bad current value', () => {
		const fields = base();
		const key = template.resources[0].key;
		fields[`res.${key}.current`] = 'x';
		const result = parseSheetEdit(template, form(fields));
		expect(!result.ok && result.errors[`res.${key}.current`]).toBe('not_a_number');
	});
});

describe('parseEffect', () => {
	it('accepts a name with optional rounds', () => {
		expect(parseEffect(form({ effect_name: ' Poisoned ', effect_rounds: '3' }))).toEqual({
			ok: true,
			value: { name: 'Poisoned', description: '', rounds: 3 }
		});
		expect(parseEffect(form({ effect_name: 'Blessed' }))).toMatchObject({
			ok: true,
			value: { rounds: null }
		});
	});

	it('rejects a missing name and bad rounds', () => {
		expect(parseEffect(form({}))).toEqual({ ok: false, error: 'required' });
		expect(parseEffect(form({ effect_name: 'x', effect_rounds: '0' }))).toEqual({
			ok: false,
			error: 'out_of_range'
		});
	});
});
