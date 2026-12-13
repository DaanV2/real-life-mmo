// Pure chat helpers (validation and display), unit tested in chat.spec.ts.

export const CHAT_MESSAGE_MAX = 1000;

export type ChatBodyError = 'empty' | 'too_long';

/** Trims a message and checks its length. Line breaks inside the message are kept. */
export function parseChatBody(
	raw: string
): { ok: true; body: string } | { ok: false; error: ChatBodyError } {
	const body = raw.replace(/\r\n/g, '\n').trim();
	if (body.length === 0) return { ok: false, error: 'empty' };
	if (body.length > CHAT_MESSAGE_MAX) return { ok: false, error: 'too_long' };
	return { ok: true, body };
}

/** Text of an unread badge: nothing for zero, "9+" for a long backlog. */
export function badgeLabel(count: number): string {
	if (count <= 0) return '';
	return count > 9 ? '9+' : String(count);
}

/** Display name of a user; staff accounts have no display name, so fall back to the login. */
export function contactName(user: { displayName: string; username: string }): string {
	return user.displayName || user.username;
}
