// Character sheet data and form parsing, shared by the wizard (client) and the server action.
// Only shape and ranges are checked: species, class and abilities are free text, and nothing is
// calculated except attribute modifiers (see #lib/domain/template/modifiers.ts).

import type { Result } from '#lib/result.ts';
import type { ResourceDef, RuleTemplate } from '#lib/domain/template/types.ts';

export const TEXT_MAX = 40;
export const DESCRIPTION_MAX = 300;
export const ABILITIES_MAX = 20;
export const LEVEL_MIN = 1;
export const LEVEL_MAX = 20;
export const RESOURCE_MAX = 999;
export const STAT_MIN = -99;
export const STAT_MAX = 999;

export interface Ability {
	name: string;
	/** Free text, e.g. "1 Hope", "Spell slot (2nd)". */
	cost: string;
	/** Free text, e.g. "Melee", "Far", "60 ft". */
	range: string;
	description: string;
}

export interface Resource {
	current: number;
	max: number;
}

export interface CharacterSheet {
	species: string;
	className: string;
	level: number;
	attributes: Record<string, number>;
	resources: Record<string, Resource>;
	stats: Record<string, number>;
	abilities: Ability[];
}

export type SheetError = 'required' | 'too_long' | 'out_of_range' | 'not_a_number' | 'too_many';

/** A new character's resource: full, or empty for counters that fill up (Stress). */
function startingResource(def: ResourceDef, max: number): Resource {
	return { current: def.startsEmpty ? 0 : max, max };
}

/** A fresh sheet with the template's defaults. */
export function defaultSheet(template: RuleTemplate): CharacterSheet {
	return {
		species: '',
		className: '',
		level: 1,
		attributes: Object.fromEntries(template.attributes.map((a) => [a.key, a.default])),
		resources: Object.fromEntries(
			template.resources.map((r) => [r.key, startingResource(r, r.defaultMax)])
		),
		stats: Object.fromEntries(template.stats.map((s) => [s.key, s.default])),
		abilities: []
	};
}

/**
 * A stored sheet with the template's current defaults filled in for attributes, resources and stats
 * it has no value for, e.g. rows the GM added to a custom template after the character was made.
 */
export function withTemplateDefaults<
	T extends Pick<CharacterSheet, 'attributes' | 'resources' | 'stats'>
>(template: RuleTemplate, sheet: T): T {
	const defaults = defaultSheet(template);
	return {
		...sheet,
		attributes: { ...defaults.attributes, ...sheet.attributes },
		resources: { ...defaults.resources, ...sheet.resources },
		stats: { ...defaults.stats, ...sheet.stats }
	};
}

/** Minimal FormData-like reader so the parser can be unit tested with plain objects. */
export interface FormReader {
	get(name: string): FormDataEntryValue | null;
	getAll(name: string): FormDataEntryValue[];
}

const text = (value: FormDataEntryValue | null | undefined): string =>
	typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

function int(raw: string, min: number, max: number): number | SheetError {
	if (!/^-?\d+$/.test(raw)) return 'not_a_number';
	const value = Number(raw);
	return value < min || value > max ? 'out_of_range' : value;
}

/**
 * Field names: `species`, `class`, `level`, `attr.<key>`, `res.<key>` (max), `stat.<key>`,
 * and parallel lists `ability.name` / `ability.cost` / `ability.range` / `ability.description`.
 * Errors are keyed by field name; abilities as `ability.<index>.<field>`.
 */
export function parseSheet(
	template: RuleTemplate,
	form: FormReader
): { ok: true; value: CharacterSheet } | { ok: false; errors: Record<string, SheetError> } {
	const errors: Record<string, SheetError> = {};
	const sheet = defaultSheet(template);

	const species = text(form.get('species'));
	if (!species) errors.species = 'required';
	else if (species.length > TEXT_MAX) errors.species = 'too_long';
	sheet.species = species;

	const className = text(form.get('class'));
	if (!className) errors.class = 'required';
	else if (className.length > TEXT_MAX) errors.class = 'too_long';
	sheet.className = className;

	const level = int(text(form.get('level')), LEVEL_MIN, LEVEL_MAX);
	if (typeof level === 'number') sheet.level = level;
	else errors.level = level;

	for (const attr of template.attributes) {
		const value = int(text(form.get(`attr.${attr.key}`)), attr.min, attr.max);
		if (typeof value === 'number') sheet.attributes[attr.key] = value;
		else errors[`attr.${attr.key}`] = value;
	}

	for (const res of template.resources) {
		const value = int(text(form.get(`res.${res.key}`)), 0, RESOURCE_MAX);
		if (typeof value === 'number') sheet.resources[res.key] = startingResource(res, value);
		else errors[`res.${res.key}`] = value;
	}

	for (const stat of template.stats) {
		const value = int(text(form.get(`stat.${stat.key}`)), STAT_MIN, STAT_MAX);
		if (typeof value === 'number') sheet.stats[stat.key] = value;
		else errors[`stat.${stat.key}`] = value;
	}

	const names = form.getAll('ability.name');
	const costs = form.getAll('ability.cost');
	const ranges = form.getAll('ability.range');
	const descriptions = form.getAll('ability.description');
	names.forEach((rawName, i) => {
		// A field the template hides is dropped, whatever was posted.
		const ability = {
			name: text(rawName),
			cost: template.abilityFields?.cost === null ? '' : text(costs[i]),
			range: template.abilityFields?.range === null ? '' : text(ranges[i]),
			description: text(descriptions[i])
		};
		// Rows left completely empty are ignored (an "add ability" row the player didn't fill in).
		if (!ability.name && !ability.cost && !ability.range && !ability.description) return;
		if (!ability.name) errors[`ability.${i}.name`] = 'required';
		for (const field of ['name', 'cost', 'range'] as const) {
			if (ability[field].length > TEXT_MAX) errors[`ability.${i}.${field}`] = 'too_long';
		}
		if (ability.description.length > DESCRIPTION_MAX) {
			errors[`ability.${i}.description`] = 'too_long';
		}
		sheet.abilities.push(ability);
	});
	if (sheet.abilities.length > ABILITIES_MAX) errors.abilities = 'too_many';

	return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: sheet };
}

/** Moves a resource's current value by `delta`, staying within 0..max. */
export function adjustResource(resource: Resource, delta: number): Resource {
	return { ...resource, current: Math.min(Math.max(resource.current + delta, 0), resource.max) };
}

/**
 * Parses the GM's edit form: the wizard fields plus `res.<key>.current`. Unlike the wizard, current
 * values are kept (not reset to full), and clamped to the new maximum.
 */
export function parseSheetEdit(
	template: RuleTemplate,
	form: FormReader
): { ok: true; value: CharacterSheet } | { ok: false; errors: Record<string, SheetError> } {
	const parsed = parseSheet(template, form);
	const errors = parsed.ok ? {} : { ...parsed.errors };
	const sheet = parsed.ok ? parsed.value : defaultSheet(template);

	for (const res of template.resources) {
		const max = sheet.resources[res.key].max;
		const current = int(text(form.get(`res.${res.key}.current`)), 0, RESOURCE_MAX);
		if (typeof current === 'number') {
			sheet.resources[res.key] = { current: Math.min(current, max), max };
		} else {
			errors[`res.${res.key}.current`] = current;
		}
	}

	return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: sheet };
}

export const EFFECT_NAME_MAX = 30;
export const EFFECT_ROUNDS_MAX = 99;

export type EffectError = 'required' | 'too_long' | 'out_of_range';

/** Status effect form: name, optional description and optional rounds (blank = until removed). */
export function parseEffect(
	form: FormReader
): Result<{ name: string; description: string; rounds: number | null }, EffectError> {
	const name = text(form.get('effect_name'));
	const description = text(form.get('effect_description'));
	const rawRounds = text(form.get('effect_rounds'));
	if (!name) return { ok: false, error: 'required' };
	if (name.length > EFFECT_NAME_MAX || description.length > DESCRIPTION_MAX) {
		return { ok: false, error: 'too_long' };
	}
	let rounds: number | null = null;
	if (rawRounds) {
		const value = int(rawRounds, 1, EFFECT_ROUNDS_MAX);
		if (typeof value !== 'number') return { ok: false, error: 'out_of_range' };
		rounds = value;
	}
	return { ok: true, value: { name, description, rounds } };
}
