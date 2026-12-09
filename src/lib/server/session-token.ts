import { createHash, randomBytes } from 'node:crypto';

export const SESSION_COOKIE = 'rlmmo_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Sessions are extended when less than this much time is left. */
export const SESSION_RENEW_MS = 15 * 24 * 60 * 60 * 1000;

/** Random, URL-safe token stored only in the user's cookie. */
export function generateSessionToken(): string {
	return randomBytes(32).toString('base64url');
}

/** The database stores a hash of the token so a leaked DB cannot be used to hijack sessions. */
export function sessionIdFromToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export function shouldRenew(expiresAt: Date, now = Date.now()): boolean {
	return expiresAt.getTime() - now < SESSION_RENEW_MS;
}
