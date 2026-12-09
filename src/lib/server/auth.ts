import { hash, verify } from '@node-rs/argon2';
import type { Cookies } from '@sveltejs/kit';
import { count, eq } from 'drizzle-orm';
import { getDb } from './db';
import { sessions, users, type Role, type User } from './db/schema';
import {
	SESSION_COOKIE,
	SESSION_TTL_MS,
	generateSessionToken,
	sessionIdFromToken,
	shouldRenew
} from './session-token';
import { normalizeUsername } from '#lib/auth-rules.ts';

export { SESSION_COOKIE };

export type SessionUser = Pick<User, 'id' | 'username' | 'role'>;

const ARGON2_OPTIONS = {
	memoryCost: 19456,
	timeCost: 2,
	outputLen: 32,
	parallelism: 1
};

export function hashPassword(password: string): Promise<string> {
	return hash(password, ARGON2_OPTIONS);
}

export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
	return verify(passwordHash, password, ARGON2_OPTIONS);
}

export function countUsers(): number {
	const row = getDb().select({ n: count() }).from(users).get();
	return row?.n ?? 0;
}

export function findUserByUsername(username: string): User | undefined {
	return getDb()
		.select()
		.from(users)
		.where(eq(users.username, normalizeUsername(username)))
		.get();
}

export async function createUser(username: string, password: string, role: Role): Promise<User> {
	const passwordHash = await hashPassword(password);
	return getDb()
		.insert(users)
		.values({ username: normalizeUsername(username), passwordHash, role })
		.returning()
		.get();
}

/** Creates a session and returns the raw token for the cookie. */
export function createSession(userId: string): { token: string; expiresAt: Date } {
	const token = generateSessionToken();
	const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
	getDb()
		.insert(sessions)
		.values({ id: sessionIdFromToken(token), userId, expiresAt })
		.run();
	return { token, expiresAt };
}

/** Looks up the session for a token; deletes expired ones and slides the expiry when needed. */
export function validateSessionToken(
	token: string
): { user: SessionUser; expiresAt: Date; renewed: boolean } | null {
	const db = getDb();
	const id = sessionIdFromToken(token);
	const row = db
		.select({
			userId: users.id,
			username: users.username,
			role: users.role,
			expiresAt: sessions.expiresAt
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.id, id))
		.get();
	if (!row) return null;

	if (row.expiresAt.getTime() <= Date.now()) {
		db.delete(sessions).where(eq(sessions.id, id)).run();
		return null;
	}

	let expiresAt = row.expiresAt;
	let renewed = false;
	if (shouldRenew(expiresAt)) {
		expiresAt = new Date(Date.now() + SESSION_TTL_MS);
		db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id)).run();
		renewed = true;
	}
	return {
		user: { id: row.userId, username: row.username, role: row.role },
		expiresAt,
		renewed
	};
}

export function invalidateSession(token: string): void {
	getDb()
		.delete(sessions)
		.where(eq(sessions.id, sessionIdFromToken(token)))
		.run();
}

// Plain http on the LAN: the cookie must NOT be `secure`, otherwise browsers drop it.
export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: false,
		expires: expiresAt
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax', secure: false });
}

/** Creates a session for the user and sets the cookie. */
export function signIn(cookies: Cookies, userId: string): void {
	const { token, expiresAt } = createSession(userId);
	setSessionCookie(cookies, token, expiresAt);
}
