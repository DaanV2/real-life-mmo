import { m } from '#lib/paraglide/messages.js';
import { BUILTIN_TEMPLATES } from './builtin';
import type { LocalizedText, RuleTemplate } from './types';

export * from './types';
export * from './modifiers';
export * from './custom';
export { BUILTIN_TEMPLATES, DND5E, DAGGERHEART } from './builtin';

const messages = m as unknown as Record<string, (() => string) | undefined>;

/** Resolves template text: message keys are translated, raw strings are returned as-is. */
export function localize(text: LocalizedText): string {
	if (typeof text === 'string') return text;
	return messages[text.key]?.() ?? text.key;
}

/** Labels for the ability cost / range inputs; `null` means the template hides that field. */
export function abilityFieldLabels(template: RuleTemplate): {
	cost: string | null;
	range: string | null;
} {
	const fields = template.abilityFields;
	return {
		cost: fields ? (fields.cost === null ? null : localize(fields.cost)) : m.field_ability_cost(),
		range: fields
			? fields.range === null
				? null
				: localize(fields.range)
			: m.field_ability_range()
	};
}

/** Built-in template by id. Custom templates are looked up server-side. */
export function findBuiltinTemplate(id: string): RuleTemplate | undefined {
	return BUILTIN_TEMPLATES.find((t) => t.id === id);
}
