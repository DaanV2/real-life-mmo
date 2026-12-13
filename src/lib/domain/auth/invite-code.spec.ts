import { describe, expect, it } from 'vitest';
import {
	INVITE_ALPHABET,
	INVITE_LENGTH,
	formatInviteCode,
	generateInviteCode,
	normalizeInviteCode
} from './invite-code';

describe('invite codes', () => {
	it('generates codes of the right length from the safe alphabet', () => {
		for (let i = 0; i < 200; i++) {
			const code = generateInviteCode();
			expect(code).toHaveLength(INVITE_LENGTH);
			for (const ch of code) expect(INVITE_ALPHABET).toContain(ch);
		}
	});

	it('never uses look-alike characters', () => {
		expect(INVITE_ALPHABET).not.toMatch(/[01OIL]/);
	});

	it('normalizes user input', () => {
		expect(normalizeInviteCode(' abc-234 ')).toBe('ABC234');
		expect(normalizeInviteCode('ab c2 34')).toBe('ABC234');
	});

	it('formats codes for display', () => {
		expect(formatInviteCode('ABC234')).toBe('ABC-234');
		expect(normalizeInviteCode(formatInviteCode('ABC234'))).toBe('ABC234');
	});
});
