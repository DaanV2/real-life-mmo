// Character sheet data and form parsing, shared by the wizard (client) and the server action.
// Only shape and ranges are checked: species, class and abilities are free text, and nothing is
// calculated except attribute modifiers (see #lib/templates/modifiers.ts).

import type { ResourceDef, RuleTemplate } from '#lib/templates/types.ts';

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
		const ability = {
			name: text(rawName),
			cost: text(costs[i]),
			range: text(ranges[i]),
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
