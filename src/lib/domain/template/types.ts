import type { ResourceColor } from '#lib/ui/bar.ts';

// Rule templates describe which attributes, resources and stats a character sheet shows.
// Built-in templates live in code (./builtin.ts); custom ones will be stored as JSON in the DB,
// so everything here must stay JSON-serializable.

/**
 * Display text: a raw string (custom templates, GM-entered) or a Paraglide message key
 * (built-in templates, so they can be translated). Resolve with `localize()`.
 */
export type LocalizedText = string | { key: string };

/**
 * How an attribute value turns into a roll modifier:
 * - `dnd`: floor((score - 10) / 2)
 * - `flat`: the value is the modifier (Daggerheart traits)
 * - `none`: no modifier shown
 */
export type ModifierMode = 'dnd' | 'flat' | 'none';

/** `dnd`: proficiency bonus from level (+2 at 1, +6 at 17). */
export type ProficiencyMode = 'dnd' | 'none';

/** `ordered`: classic initiative order. `spotlight`: Daggerheart-style spotlight flow. */
export type InitiativeMode = 'ordered' | 'spotlight';

export interface AttributeDef {
	key: string;
	label: LocalizedText;
	/** Compact label for tight layouts, e.g. "STR". */
	short?: string;
	min: number;
	max: number;
	default: number;
}

export interface ResourceDef {
	key: string;
	label: LocalizedText;
	/** `bar` for large pools (HP 0–120), `pips` for small counters (Hope 0–6). */
	display: 'bar' | 'pips';
	color: ResourceColor;
	defaultMax: number;
	/** New characters start at 0 instead of full (counters that fill up, like Stress). */
	startsEmpty?: boolean;
}

/** Free-entry numbers shown on the sheet (AC, Evasion, thresholds...). */
export interface StatDef {
	key: string;
	label: LocalizedText;
	default: number;
}

export interface RuleTemplate {
	id: string;
	name: LocalizedText;
	builtin: boolean;
	modifier: ModifierMode;
	proficiency: ProficiencyMode;
	initiative: InitiativeMode;
	/** What the system calls species / class, e.g. "Ancestry" in Daggerheart. */
	speciesLabel: LocalizedText;
	classLabel: LocalizedText;
	/**
	 * Labels of the optional ability fields; `null` hides a field. Absent (built-ins) shows both
	 * with the default "Cost" and "Range" labels.
	 */
	abilityFields?: { cost: LocalizedText | null; range: LocalizedText | null };
	attributes: AttributeDef[];
	resources: ResourceDef[];
	stats: StatDef[];
	/** Shown as suggestions in the character wizard; any free text is accepted. */
	suggestions: { species: string[]; classes: string[] };
}
