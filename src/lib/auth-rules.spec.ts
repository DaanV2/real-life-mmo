import { describe, expect, it } from 'vitest';
import { normalizeUsername, validatePassword, validateUsername } from './auth-rules';

describe('auth rules', () => {
	it('normalizes usernames', () => {
		expect(normalizeUsername('  Aria_01 ')).toBe('aria_01');
	});

	it('validates usernames', () => {
		expect(validateUsername('gm')).toBe('username_length');
		expect(validateUsername('a'.repeat(33))).toBe('username_length');
		expect(validateUsername('bad name')).toBe('username_chars');
		expect(validateUsername('Good-Name_1')).toBeNull();
		expect(validateUsername(undefined)).toBe('username_length');
	});

	it('validates passwords', () => {
		expect(validatePassword('12345')).toBe('password_length');
		expect(validatePassword('123456')).toBeNull();
		expect(validatePassword(null)).toBe('password_length');
	});
});
