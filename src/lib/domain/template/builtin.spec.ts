import { describe, expect, it } from 'vitest';
import en from '../../../../messages/en.json';
import { BUILTIN_TEMPLATES } from './builtin';
import type { LocalizedText } from './types';

const keys = new Set(Object.keys(en));
const texts = (t: (typeof BUILTIN_TEMPLATES)[number]): LocalizedText[] => [
	t.name,
	t.speciesLabel,
	t.classLabel,
	...t.attributes.map((a) => a.label),
	...t.resources.map((r) => r.label),
	...t.stats.map((s) => s.label)
];

describe.each(BUILTIN_TEMPLATES)('built-in template $id', (template) => {
	it('has unique keys per section', () => {
		for (const list of [template.attributes, template.resources, template.stats]) {
			const ids = list.map((x) => x.key);
			expect(new Set(ids).size).toBe(ids.length);
		}
	});

	it('has defaults inside the attribute range', () => {
		for (const a of template.attributes) {
			expect(a.default).toBeGreaterThanOrEqual(a.min);
			expect(a.default).toBeLessThanOrEqual(a.max);
		}
	});

	it('only references existing message keys', () => {
		for (const text of texts(template)) {
			if (typeof text !== 'string') expect(keys, text.key).toContain(text.key);
		}
	});
});
