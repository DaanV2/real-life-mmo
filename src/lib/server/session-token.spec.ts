import { describe, expect, it } from 'vitest';
import {
	SESSION_RENEW_MS,
	generateSessionToken,
	sessionIdFromToken,
	shouldRenew
} from './session-token';

describe('session tokens', () => {
	it('generates unique, URL-safe tokens', () => {
		const a = generateSessionToken();
		expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(generateSessionToken()).not.toBe(a);
	});

	it('hashes tokens deterministically', () => {
		expect(sessionIdFromToken('abc')).toBe(sessionIdFromToken('abc'));
		expect(sessionIdFromToken('abc')).toMatch(/^[0-9a-f]{64}$/);
	});

	it('renews sessions close to expiry', () => {
		const now = Date.now();
		expect(shouldRenew(new Date(now + SESSION_RENEW_MS - 1), now)).toBe(true);
		expect(shouldRenew(new Date(now + SESSION_RENEW_MS + 60_000), now)).toBe(false);
	});
});
