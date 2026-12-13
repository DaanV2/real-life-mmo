import { describe, expect, it } from 'vitest';
import { optionalString, positiveInt } from './env-parse';

describe('env parsing', () => {
	it('treats blank strings as unset', () => {
		expect(optionalString(undefined)).toBeUndefined();
		expect(optionalString('   ')).toBeUndefined();
		expect(optionalString(' ./data ')).toBe('./data');
	});

	it('parses positive integers with defaults', () => {
		const port = positiveInt('PORT', 3000);
		expect(port(undefined)).toBe(3000);
		expect(port('8080')).toBe(8080);
		expect(() => port('abc')).toThrow(/PORT/);
		expect(() => port('-1')).toThrow();
	});
});
