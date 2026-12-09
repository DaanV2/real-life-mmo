import { describe, expect, it } from 'vitest';
import {
	canUseActiveCampaign,
	cleanCharacterName,
	normalizeCharacterName,
	normalizeUsername,
	validateCharacterName,
	validatePassword,
	validateUsername
} from './auth-rules';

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

	it('cleans and normalizes character names', () => {
		expect(cleanCharacterName('  Aria   Dawnseeker ')).toBe('Aria Dawnseeker');
		expect(normalizeCharacterName('  Aria   Dawnseeker ')).toBe('aria dawnseeker');
		// Composed and decomposed "é" are the same character.
		expect(normalizeCharacterName('Renée')).toBe(normalizeCharacterName('Renée'));
	});

	it('validates character names', () => {
		expect(validateCharacterName("O'Brien")).toBeNull();
		expect(validateCharacterName('Zeke the 3rd')).toBeNull();
		expect(validateCharacterName('Björn Ironfist')).toBeNull();
		expect(validateCharacterName('A')).toBe('name_length');
		expect(validateCharacterName('   A   ')).toBe('name_length');
		expect(validateCharacterName('x'.repeat(33))).toBe('name_length');
		expect(validateCharacterName('Bad\u0000Name')).toBe('name_chars');
		expect(validateCharacterName(42)).toBe('name_length');
	});

	it('validates passwords', () => {
		expect(validatePassword('12345')).toBe('password_length');
		expect(validatePassword('123456')).toBeNull();
		expect(validatePassword(null)).toBe('password_length');
	});
});

describe('canUseActiveCampaign', () => {
	it('always lets staff in', () => {
		expect(canUseActiveCampaign({ role: 'gm', campaignId: null }, null)).toBe(true);
		expect(canUseActiveCampaign({ role: 'display', campaignId: null }, 'c1')).toBe(true);
	});

	it('only lets characters of the active campaign in', () => {
		expect(canUseActiveCampaign({ role: 'player', campaignId: 'c1' }, 'c1')).toBe(true);
		expect(canUseActiveCampaign({ role: 'player', campaignId: 'c1' }, 'c2')).toBe(false);
		expect(canUseActiveCampaign({ role: 'player', campaignId: 'c1' }, null)).toBe(false);
		expect(canUseActiveCampaign({ role: 'player', campaignId: null }, 'c1')).toBe(false);
	});
});
