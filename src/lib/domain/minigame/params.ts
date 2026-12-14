// Settings the GM picks when sending a minigame. Each game declares its settings as a list of
// `ParamSpec`s; the send form is drawn from that list and `parseParams` checks what came back.

import { err, ok, type Result } from '#lib/result.ts';

interface BaseSpec {
	/** Stored under this key in the minigame's params; the form field is `param_<key>`. */
	key: string;
	label: () => string;
	hint?: () => string;
}

/** One of a fixed list of values, shown as a select. */
export interface ChoiceSpec extends BaseSpec {
	type: 'choice';
	options: readonly string[];
	default: string;
	/** Text of an option; the raw value is shown when this is left out. */
	optionLabel?: (value: string) => string;
}

/** A whole number between `min` and `max`, shown as a number field. */
export interface NumberSpec extends BaseSpec {
	type: 'number';
	min: number;
	max: number;
	default: number;
}

export type ParamSpec = ChoiceSpec | NumberSpec;

/** Parsed settings: a choice is stored as its string, a number as a number. */
export type ParamValues = Record<string, string | number>;

/** Form field name of a setting. */
export const paramField = (key: string) => `param_${key}`;

/** The defaults of every setting, e.g. for a form that has not been filled in yet. */
export function defaultParams(specs: readonly ParamSpec[]): ParamValues {
	return Object.fromEntries(specs.map((spec) => [spec.key, spec.default]));
}

/**
 * Checks one value per spec. `read(key)` returns the submitted text, or null when the field was
 * not sent; a missing or empty field takes the spec's default.
 */
export function parseParams(
	specs: readonly ParamSpec[],
	read: (key: string) => string | null
): Result<ParamValues, 'minigame_param'> {
	const values: ParamValues = {};
	for (const spec of specs) {
		const raw = read(spec.key)?.trim() ?? '';
		if (raw === '') {
			values[spec.key] = spec.default;
		} else if (spec.type === 'choice') {
			if (!spec.options.includes(raw)) return err('minigame_param');
			values[spec.key] = raw;
		} else {
			const n = Number(raw);
			if (!Number.isInteger(n) || n < spec.min || n > spec.max) return err('minigame_param');
			values[spec.key] = n;
		}
	}
	return ok(values);
}
