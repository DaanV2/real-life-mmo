import { describe, expect, it } from 'vitest';
import { CHAT_MESSAGE_MAX, badgeLabel, contactName, parseChatBody } from './chat';

describe('parseChatBody', () => {
	it('trims and accepts a message', () => {
		expect(parseChatBody('  hello there \n')).toEqual({ ok: true, body: 'hello there' });
	});

	it('rejects empty and whitespace-only messages', () => {
		expect(parseChatBody('')).toEqual({ ok: false, error: 'empty' });
		expect(parseChatBody(' \n\t ')).toEqual({ ok: false, error: 'empty' });
	});

	it('enforces the length limit', () => {
		expect(parseChatBody('a'.repeat(CHAT_MESSAGE_MAX)).ok).toBe(true);
		expect(parseChatBody('a'.repeat(CHAT_MESSAGE_MAX + 1))).toEqual({
			ok: false,
			error: 'too_long'
		});
	});

	it('normalizes line endings', () => {
		expect(parseChatBody('a\r\nb')).toEqual({ ok: true, body: 'a\nb' });
	});
});

describe('badgeLabel', () => {
	it('hides zero and caps long backlogs', () => {
		expect(badgeLabel(0)).toBe('');
		expect(badgeLabel(3)).toBe('3');
		expect(badgeLabel(9)).toBe('9');
		expect(badgeLabel(10)).toBe('9+');
	});
});

describe('contactName', () => {
	it('prefers the display name', () => {
		expect(contactName({ displayName: 'Aria', username: 'aria' })).toBe('Aria');
		expect(contactName({ displayName: '', username: 'gamemaster' })).toBe('gamemaster');
	});
});
