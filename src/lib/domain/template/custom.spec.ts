import { describe, expect, it } from 'vitest';
import { defaultSheet, parseSheet, withTemplateDefaults } from '../character/character';
import {
	assignKeys,
	blankTemplateInput,
	parseTemplateInput,
	parseTemplatePayload,
	slugify,
	templateToInput,
	type TemplateInput
} from './custom';
import type { RuleTemplate } from './types';

function valid(): TemplateInput {
	return {
		...blankTemplateInput(),
		name: 'Dungeon Crawl',
		attributes: [
			{ key: '', label: 'Brawn', short: 'BRN', min: 1, max: 20, default: 10 },
			{ key: '', label: 'Brawn', short: '', min: 1, max: 20, default: 10 }
		],
		resources: [
			{ key: '', label: 'HP', display: 'bar', color: 'hp', defaultMax: 12, startsEmpty: false },
			{ key: '', label: 'Luck', display: 'pips', color: 'hope', defaultMax: 3, startsEmpty: true }
		],
		stats: [{ key: '', label: 'Armour class', default: 10 }],
		species: 'Elf\n  Dwarf \n\nElf',
		classes: 'Rogue'
	};
}

function parse(patch: (input: TemplateInput) => void) {
	const input = valid();
	patch(input);
	return parseTemplateInput(input);
}

describe('slugify and assignKeys', () => {
	it('makes snake_case keys with a fallback', () => {
		expect(slugify('Max HP!', 'x')).toBe('max_hp');
		expect(slugify('Étoile', 'x')).toBe('etoile');
		expect(slugify('???', 'attribute')).toBe('attribute');
	});

	it('keeps given keys and makes generated ones unique', () => {
		const keys = assignKeys(
			[
				{ key: 'brawn', label: 'Strength' },
				{ key: '', label: 'Brawn' },
				{ key: '', label: 'Brawn' }
			],
			'attribute'
		);
		expect(keys).toEqual(['brawn', 'brawn_2', 'brawn_3']);
	});

	it('rejects invalid or repeated keys', () => {
		expect(assignKeys([{ key: 'Bad Key', label: 'a' }], 'x')).toBeNull();
		expect(
			assignKeys(
				[
					{ key: 'a', label: 'a' },
					{ key: 'a', label: 'b' }
				],
				'x'
			)
		).toBeNull();
	});
});

describe('parseTemplateInput', () => {
	it('accepts a full template and generates keys', () => {
		const result = parseTemplateInput(valid());
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.attributes.map((a) => a.key)).toEqual(['brawn', 'brawn_2']);
		expect(result.value.attributes[0].short).toBe('BRN');
		expect(result.value.attributes[1].short).toBeUndefined();
		expect(result.value.resources.map((r) => r.key)).toEqual(['hp', 'luck']);
		expect(result.value.resources[1].startsEmpty).toBe(true);
		expect(result.value.resources[0].startsEmpty).toBeUndefined();
		expect(result.value.stats[0].key).toBe('armour_class');
		expect(result.value.suggestions.species).toEqual(['Elf', 'Dwarf']);
		expect(result.value.abilityFields).toEqual({ cost: 'Cost', range: 'Range' });
	});

	it('hides ability fields whose label is empty', () => {
		const result = parse((i) => {
			i.abilityCost = '  ';
			i.abilityRange = '';
		});
		expect(result.ok && result.value.abilityFields).toEqual({ cost: null, range: null });
	});

	it('requires a name', () => {
		expect(parse((i) => (i.name = '  '))).toEqual({ ok: false, error: 'name' });
		expect(parse((i) => (i.name = 'x'.repeat(41)))).toEqual({ ok: false, error: 'name' });
	});

	it('requires labels, and at least one attribute and resource', () => {
		expect(parse((i) => (i.attributes[0].label = ''))).toEqual({ ok: false, error: 'label' });
		expect(parse((i) => (i.stats[0].label = ' '))).toEqual({ ok: false, error: 'label' });
		expect(parse((i) => (i.speciesLabel = ''))).toEqual({ ok: false, error: 'label' });
		expect(parse((i) => (i.attributes = []))).toEqual({ ok: false, error: 'empty' });
		expect(parse((i) => (i.resources = []))).toEqual({ ok: false, error: 'empty' });
		// A label that happens to equal an error code is still a label.
		expect(parse((i) => (i.attributes[0].label = 'label')).ok).toBe(true);
	});

	it('limits lengths and counts', () => {
		expect(parse((i) => (i.attributes[0].label = 'x'.repeat(31)))).toEqual({
			ok: false,
			error: 'too_long'
		});
		expect(parse((i) => (i.attributes[0].short = 'toolong'))).toEqual({
			ok: false,
			error: 'too_long'
		});
		expect(
			parse((i) => {
				i.attributes = Array.from({ length: 13 }, (_, n) => ({
					key: '',
					label: `A${n}`,
					short: '',
					min: 1,
					max: 20,
					default: 10
				}));
			})
		).toEqual({ ok: false, error: 'too_many' });
		expect(parse((i) => (i.species = 'x'.repeat(41)))).toEqual({ ok: false, error: 'too_long' });
	});

	it('checks numeric ranges', () => {
		const range = { ok: false, error: 'range' };
		expect(parse((i) => (i.attributes[0].min = 30))).toEqual(range);
		expect(parse((i) => (i.attributes[0].default = 21))).toEqual(range);
		expect(parse((i) => (i.attributes[0].max = 1000))).toEqual(range);
		expect(parse((i) => (i.attributes[0].default = 1.5))).toEqual(range);
		expect(parse((i) => (i.resources[0].defaultMax = 0))).toEqual(range);
		expect(parse((i) => (i.resources[1].defaultMax = 13))).toEqual(range);
		expect(parse((i) => (i.stats[0].default = 1000))).toEqual(range);
		// @ts-expect-error a cleared number input posts null
		expect(parse((i) => (i.attributes[0].min = null))).toEqual(range);
	});

	it('allows negative attribute ranges (Daggerheart style)', () => {
		const result = parse((i) => {
			i.attributes[0] = { key: '', label: 'Agility', short: '', min: -5, max: 10, default: 0 };
		});
		expect(result.ok).toBe(true);
	});

	it('rejects unknown modes, colours and displays', () => {
		expect(parse((i) => ((i as { modifier: string }).modifier = 'magic')).ok).toBe(false);
		expect(parse((i) => (i.resources[0].color = 'neon'))).toEqual({ ok: false, error: 'invalid' });
		expect(parse((i) => ((i.resources[0] as { display: string }).display = 'dial'))).toEqual({
			ok: false,
			error: 'invalid'
		});
	});

	it('rejects repeated or malformed keys', () => {
		expect(
			parse((i) => {
				i.attributes[0].key = 'a';
				i.attributes[1].key = 'a';
			})
		).toEqual({ ok: false, error: 'key' });
		expect(parse((i) => (i.stats[0].key = '../x'))).toEqual({ ok: false, error: 'key' });
	});

	it('rejects anything that is not an object', () => {
		for (const raw of [null, 'x', 4, [], { name: 'x' }]) {
			expect(parseTemplateInput(raw).ok).toBe(false);
		}
		expect(parseTemplatePayload('not json')).toEqual({ ok: false, error: 'invalid' });
		expect(parseTemplatePayload(JSON.stringify(valid())).ok).toBe(true);
	});
});

describe('round trip and sheets', () => {
	function stored(): RuleTemplate {
		const result = parseTemplateInput(valid());
		if (!result.ok) throw new Error('invalid fixture');
		return { ...result.value, id: 'custom-1', builtin: false };
	}

	it('keeps keys stable when an edited template is saved again', () => {
		const first = stored();
		const input = templateToInput(first);
		input.attributes.unshift({ key: '', label: 'Wits', short: '', min: 1, max: 20, default: 10 });
		input.attributes[1].label = 'Muscle';
		const second = parseTemplateInput(input);
		expect(second.ok && second.value.attributes.map((a) => a.key)).toEqual([
			'wits',
			'brawn',
			'brawn_2'
		]);
	});

	it('works with the sheet parser: custom fields and hidden ability fields', () => {
		const template = stored();
		template.abilityFields = { cost: null, range: 'Reach' };
		const form = new FormData();
		form.set('species', 'Elf');
		form.set('class', 'Rogue');
		form.set('level', '1');
		form.set('attr.brawn', '12');
		form.set('attr.brawn_2', '8');
		form.set('res.hp', '12');
		form.set('res.luck', '3');
		form.set('stat.armour_class', '14');
		form.append('ability.name', 'Stab');
		form.append('ability.cost', 'ignored');
		form.append('ability.range', 'Melee');
		form.append('ability.description', 'Ouch');
		const result = parseSheet(template, form);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.attributes).toEqual({ brawn: 12, brawn_2: 8 });
		expect(result.value.resources.luck).toEqual({ current: 0, max: 3 });
		expect(result.value.abilities[0]).toMatchObject({ cost: '', range: 'Melee' });
	});

	it('fills in rows added after a character was made', () => {
		const template = stored();
		const old = {
			attributes: { brawn: 15 },
			resources: {} as Record<string, { current: number; max: number }>,
			stats: {} as Record<string, number>
		};
		const filled = withTemplateDefaults(template, old);
		expect(filled.attributes).toEqual({ brawn: 15, brawn_2: 10 });
		expect(filled.resources.hp).toEqual(defaultSheet(template).resources.hp);
		expect(filled.stats.armour_class).toBe(10);
	});
});
