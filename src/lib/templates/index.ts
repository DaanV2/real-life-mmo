import { m } from '#lib/paraglide/messages.js';
import { BUILTIN_TEMPLATES } from './builtin';
import type { LocalizedText, RuleTemplate } from './types';

export * from './types';
export * from './modifiers';
export { BUILTIN_TEMPLATES, DND5E, DAGGERHEART } from './builtin';

const messages = m as unknown as Record<string, (() => string) | undefined>;

/** Resolves template text: message keys are translated, raw strings are returned as-is. */
export function localize(text: LocalizedText): string {
	if (typeof text === 'string') return text;
	return messages[text.key]?.() ?? text.key;
}

/** Built-in template by id. Custom templates are looked up server-side. */
export function findBuiltinTemplate(id: string): RuleTemplate | undefined {
	return BUILTIN_TEMPLATES.find((t) => t.id === id);
}
