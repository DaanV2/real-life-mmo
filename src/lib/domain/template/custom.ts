// Validation for GM-authored (custom) rule templates. The editor posts one JSON document
// (`TemplateInput`); `parseTemplateInput` checks it and turns it into the stored `TemplateBody`.
// Pure, so it is unit tested without a DB or a browser.

import type { Result } from '#lib/result.ts';
import { RESOURCE_MAX, STAT_MAX, STAT_MIN } from '#lib/domain/character/character.ts';
import { RESOURCE_COLORS } from '#lib/ui/bar.ts';
import type {
	InitiativeMode,
	ModifierMode,
	ProficiencyMode,
	ResourceDef,
	RuleTemplate
} from './types';

export const TEMPLATE_LIMITS = {
	name: 40,
	label: 30,
	short: 5,
	suggestion: 40,
	suggestions: 40,
	attributes: 12,
	resources: 8,
	stats: 12,
	attributeMin: -99,
	attributeMax: 999,
	pips: 12
} as const;

export const MODIFIER_MODES: readonly ModifierMode[] = ['none', 'dnd', 'flat'];
export const PROFICIENCY_MODES: readonly ProficiencyMode[] = ['none', 'dnd'];
export const INITIATIVE_MODES: readonly InitiativeMode[] = ['ordered', 'spotlight'];

/** What is stored for a custom template: a rule template without its id and `builtin` flag. */
export type TemplateBody = Omit<RuleTemplate, 'id' | 'builtin'>;

/** What the editor form holds and posts. Keys are empty for rows that have not been saved yet. */
export interface TemplateInput {
	name: string;
	modifier: ModifierMode;
	proficiency: ProficiencyMode;
	initiative: InitiativeMode;
	speciesLabel: string;
	classLabel: string;
	/** Labels of the ability cost / range fields. Empty hides the field. */
	abilityCost: string;
	abilityRange: string;
	attributes: Array<{
		key: string;
		label: string;
		short: string;
		min: number;
		max: number;
		default: number;
	}>;
	resources: Array<{
		key: string;
		label: string;
		display: 'bar' | 'pips';
		color: string;
		defaultMax: number;
		startsEmpty: boolean;
	}>;
	stats: Array<{ key: string; label: string; default: number }>;
	/** One suggestion per line. */
	species: string;
	classes: string;
}

export type TemplateError =
	'invalid' | 'name' | 'label' | 'too_long' | 'too_many' | 'empty' | 'range' | 'key';

export type TemplateResult = Result<TemplateBody, TemplateError>;

const KEY = /^[a-z0-9_]{1,40}$/;

const clean = (value: unknown): string =>
	typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const oneOf = <T extends string>(options: readonly T[], value: unknown): T | null =>
	options.find((o) => o === value) ?? null;

/** `Max HP!` -> `max_hp`. Falls back to the prefix when nothing usable is left. */
export function slugify(label: string, fallback: string): string {
	const slug = label
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.slice(0, 30);
	return slug || fallback;
}

/**
 * Keeps keys that rows already have (character sheets refer to them) and generates the missing
 * ones from the label, unique within the list. Returns null when a given key is invalid or repeated.
 */
export function assignKeys(
	rows: Array<{ key: string; label: string }>,
	fallback: string
): string[] | null {
	const taken = new Set<string>();
	for (const row of rows) {
		if (!row.key) continue;
		if (!KEY.test(row.key) || taken.has(row.key)) return null;
		taken.add(row.key);
	}
	return rows.map((row) => {
		if (row.key) return row.key;
		const base = slugify(row.label, fallback);
		let key = base;
		for (let n = 2; taken.has(key); n++) key = `${base}_${n}`;
		taken.add(key);
		return key;
	});
}

function int(value: unknown, min: number, max: number): number | null {
	return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
		? value
		: null;
}

function lines(raw: unknown): string[] | TemplateError {
	const seen = new Set<string>();
	for (const line of typeof raw === 'string' ? raw.split(/\r?\n/) : []) {
		const text = clean(line);
		if (!text) continue;
		if (text.length > TEMPLATE_LIMITS.suggestion) return 'too_long';
		seen.add(text);
	}
	return seen.size > TEMPLATE_LIMITS.suggestions ? 'too_many' : [...seen];
}

function list(raw: unknown, max: number): Record<string, unknown>[] | TemplateError {
	if (!Array.isArray(raw) || !raw.every(isObject)) return 'invalid';
	return raw.length > max ? 'too_many' : raw;
}

/** Cleans a list of labels; returns the error code (a string) or the labels (an array). */
function labels(raws: unknown[]): string[] | TemplateError {
	const out: string[] = [];
	for (const raw of raws) {
		const text = clean(raw);
		if (!text) return 'label';
		if (text.length > TEMPLATE_LIMITS.label) return 'too_long';
		out.push(text);
	}
	return out;
}

/** Validates the editor's document. Never throws on bad input. */
export function parseTemplateInput(raw: unknown): TemplateResult {
	const fail = (error: TemplateError): TemplateResult => ({ ok: false, error });
	if (!isObject(raw)) return fail('invalid');

	const name = clean(raw.name);
	if (!name || name.length > TEMPLATE_LIMITS.name) return fail('name');

	const modifier = oneOf(MODIFIER_MODES, raw.modifier);
	const proficiency = oneOf(PROFICIENCY_MODES, raw.proficiency);
	const initiative = oneOf(INITIATIVE_MODES, raw.initiative);
	if (!modifier || !proficiency || !initiative) return fail('invalid');

	const kindLabels = labels([raw.speciesLabel, raw.classLabel]);
	if (!Array.isArray(kindLabels)) return fail(kindLabels);
	const [speciesLabel, classLabel] = kindLabels;

	const abilityLabels: Array<string | null> = [];
	for (const field of [raw.abilityCost, raw.abilityRange]) {
		const text = clean(field);
		if (text.length > TEMPLATE_LIMITS.label) return fail('too_long');
		abilityLabels.push(text || null);
	}

	// Attributes
	const attrRows = list(raw.attributes, TEMPLATE_LIMITS.attributes);
	if (typeof attrRows === 'string') return fail(attrRows);
	if (attrRows.length === 0) return fail('empty');
	const attrLabels = labels(attrRows.map((r) => r.label));
	if (!Array.isArray(attrLabels)) return fail(attrLabels);
	const attrKeys = assignKeys(
		attrRows.map((r, i) => ({ key: clean(r.key), label: attrLabels[i] })),
		'attribute'
	);
	if (!attrKeys) return fail('key');
	const attributes: RuleTemplate['attributes'] = [];
	for (const [i, row] of attrRows.entries()) {
		const min = int(row.min, TEMPLATE_LIMITS.attributeMin, TEMPLATE_LIMITS.attributeMax);
		const max = int(row.max, TEMPLATE_LIMITS.attributeMin, TEMPLATE_LIMITS.attributeMax);
		if (min === null || max === null || min > max) return fail('range');
		const value = int(row.default, min, max);
		if (value === null) return fail('range');
		const short = clean(row.short);
		if (short.length > TEMPLATE_LIMITS.short) return fail('too_long');
		attributes.push({
			key: attrKeys[i],
			label: attrLabels[i],
			...(short ? { short } : {}),
			min,
			max,
			default: value
		});
	}

	// Resources
	const resRows = list(raw.resources, TEMPLATE_LIMITS.resources);
	if (typeof resRows === 'string') return fail(resRows);
	if (resRows.length === 0) return fail('empty');
	const resLabels = labels(resRows.map((r) => r.label));
	if (!Array.isArray(resLabels)) return fail(resLabels);
	const resKeys = assignKeys(
		resRows.map((r, i) => ({ key: clean(r.key), label: resLabels[i] })),
		'resource'
	);
	if (!resKeys) return fail('key');
	const resources: ResourceDef[] = [];
	for (const [i, row] of resRows.entries()) {
		const display = oneOf(['bar', 'pips'] as const, row.display);
		const color = oneOf(RESOURCE_COLORS, row.color);
		if (!display || !color) return fail('invalid');
		const defaultMax = int(
			row.defaultMax,
			1,
			display === 'pips' ? TEMPLATE_LIMITS.pips : RESOURCE_MAX
		);
		if (defaultMax === null) return fail('range');
		resources.push({
			key: resKeys[i],
			label: resLabels[i],
			display,
			color,
			defaultMax,
			...(row.startsEmpty === true ? { startsEmpty: true } : {})
		});
	}

	// Stats (may be empty)
	const statRows = list(raw.stats, TEMPLATE_LIMITS.stats);
	if (typeof statRows === 'string') return fail(statRows);
	const statLabels = labels(statRows.map((r) => r.label));
	if (!Array.isArray(statLabels)) return fail(statLabels);
	const statKeys = assignKeys(
		statRows.map((r, i) => ({ key: clean(r.key), label: statLabels[i] })),
		'stat'
	);
	if (!statKeys) return fail('key');
	const stats: RuleTemplate['stats'] = [];
	for (const [i, row] of statRows.entries()) {
		const value = int(row.default, STAT_MIN, STAT_MAX);
		if (value === null) return fail('range');
		stats.push({ key: statKeys[i], label: statLabels[i], default: value });
	}

	const species = lines(raw.species);
	const classes = lines(raw.classes);
	if (typeof species === 'string') return fail(species);
	if (typeof classes === 'string') return fail(classes);

	return {
		ok: true,
		value: {
			name,
			modifier,
			proficiency,
			initiative,
			speciesLabel,
			classLabel,
			abilityFields: { cost: abilityLabels[0], range: abilityLabels[1] },
			attributes,
			resources,
			stats,
			suggestions: { species, classes }
		}
	};
}

/** Parses the posted `payload` field (JSON text). */
export function parseTemplatePayload(payload: string): TemplateResult {
	try {
		return parseTemplateInput(JSON.parse(payload));
	} catch {
		return { ok: false, error: 'invalid' };
	}
}

const text = (value: RuleTemplate['name'] | null | undefined): string =>
	typeof value === 'string' ? value : '';

/** Stored body -> editor document. */
export function templateToInput(body: TemplateBody): TemplateInput {
	return {
		name: text(body.name),
		modifier: body.modifier,
		proficiency: body.proficiency,
		initiative: body.initiative,
		speciesLabel: text(body.speciesLabel),
		classLabel: text(body.classLabel),
		abilityCost: text(body.abilityFields?.cost),
		abilityRange: text(body.abilityFields?.range),
		attributes: body.attributes.map((a) => ({
			key: a.key,
			label: text(a.label),
			short: a.short ?? '',
			min: a.min,
			max: a.max,
			default: a.default
		})),
		resources: body.resources.map((r) => ({
			key: r.key,
			label: text(r.label),
			display: r.display,
			color: r.color,
			defaultMax: r.defaultMax,
			startsEmpty: r.startsEmpty === true
		})),
		stats: body.stats.map((s) => ({ key: s.key, label: text(s.label), default: s.default })),
		species: body.suggestions.species.join('\n'),
		classes: body.suggestions.classes.join('\n')
	};
}

/** A starting point for "New template". */
export function blankTemplateInput(): TemplateInput {
	return {
		name: '',
		modifier: 'none',
		proficiency: 'none',
		initiative: 'ordered',
		speciesLabel: 'Species',
		classLabel: 'Class',
		abilityCost: 'Cost',
		abilityRange: 'Range',
		attributes: [{ key: '', label: '', short: '', min: 1, max: 20, default: 10 }],
		resources: [
			{ key: '', label: 'HP', display: 'bar', color: 'hp', defaultMax: 10, startsEmpty: false }
		],
		stats: [],
		species: '',
		classes: ''
	};
}
