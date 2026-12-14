import { describe, expect, it } from 'vitest';
import { defaultParams, paramField, parseParams, type ParamSpec } from './params';

const label = () => 'x';
const specs: ParamSpec[] = [
	{ key: 'mode', type: 'choice', label, options: ['a', 'b'], default: 'a' },
	{ key: 'count', type: 'number', label, min: 1, max: 5, default: 3 }
];
const reader = (values: Record<string, string>) => (key: string) => values[key] ?? null;

describe('parseParams', () => {
	it('reads choices as strings and numbers as numbers', () => {
		expect(parseParams(specs, reader({ mode: 'b', count: '5' }))).toEqual({
			ok: true,
			value: { mode: 'b', count: 5 }
		});
	});

	it('falls back to the defaults for missing or empty fields', () => {
		expect(parseParams(specs, reader({ count: ' ' }))).toEqual({
			ok: true,
			value: defaultParams(specs)
		});
	});

	it('rejects unknown choices and numbers out of range or with a fraction', () => {
		const cases: Record<string, string>[] = [
			{ mode: 'c' },
			{ count: '0' },
			{ count: '6' },
			{ count: '2.5' }
		];
		for (const values of cases) {
			expect(parseParams(specs, reader(values))).toEqual({ ok: false, error: 'minigame_param' });
		}
	});
});

it('names form fields after the setting', () => {
	expect(paramField('timeLimit')).toBe('param_timeLimit');
});
