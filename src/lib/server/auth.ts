import { hash, verify } from '@node-rs/argon2';
import type { Cookies } from '@sveltejs/kit';
import { and, count, eq, isNull } from 'drizzle-orm';
import { getDb } from './db';
import { sessions, users, type Role, type User } from './db/schema';
import {
	SESSION_COOKIE,
	SESSION_TTL_MS,
	generateSessionToken,
	sessionIdFromToken,
	shouldRenew
} from './session-token';
import {
	canUseActiveCampaign,
	cleanCharacterName,
	normalizeCharacterName,
	normalizeUsername
} from '#lib/domain/auth/auth-rules.ts';

export { SESSION_COOKIE };

export type SessionUser = Pick<User, 'id' | 'username' | 'displayName' | 'role' | 'campaignId'>;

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

/** Staff account (GM / display) by username. */
export function findStaffUser(username: string): User | undefined {
	return getDb()
		.select()
		.from(users)
		.where(and(isNull(users.campaignId), eq(users.username, normalizeUsername(username))))
		.get();
}

/** Character account by name within a campaign. */
export function findCharacterUser(campaignId: string, name: string): User | undefined {
	return getDb()
		.select()
		.from(users)
		.where(and(eq(users.campaignId, campaignId), eq(users.username, normalizeCharacterName(name))))
		.get();
}

/**
 * Account for the login form's name field: staff first, then a character of the active campaign.
 * Character names that match a staff username are refused at sign-up, so this is unambiguous.
 */
export function findLoginUser(name: string, activeCampaignId: string | null): User | undefined {
	return (
		findStaffUser(name) ??
		(activeCampaignId ? findCharacterUser(activeCampaignId, name) : undefined)
	);
}

export async function createUser(username: string, password: string, role: Role): Promise<User> {
	const passwordHash = await hashPassword(password);
	const login = normalizeUsername(username);
	// Staff accounts win at login, so one must not reuse any character's name, in any campaign.
	// Checked after hashing: nothing can slip in between this and the insert.
	if (getDb().select({ id: users.id }).from(users).where(eq(users.username, login)).get()) {
		throw new NameTakenError();
	}
	return getDb()
		.insert(users)
		.values({ username: login, displayName: login, passwordHash, role })
		.returning()
		.get();
}

/** Thrown by createCharacterUser when the name is taken (also on a race between two sign-ups). */
export class NameTakenError extends Error {}

/** Creates a player account: the character itself, in the given campaign. */
export async function createCharacterUser(
	campaignId: string,
	name: string,
	password: string
): Promise<User> {
	if (findStaffUser(normalizeCharacterName(name)) || findCharacterUser(campaignId, name)) {
		throw new NameTakenError();
	}
	const passwordHash = await hashPassword(password);
	try {
		return getDb()
			.insert(users)
			.values({
				username: normalizeCharacterName(name),
				displayName: cleanCharacterName(name),
				passwordHash,
				role: 'player',
				campaignId
			})
			.returning()
			.get();
	} catch (err) {
		if ((err as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') throw new NameTakenError();
		throw err;
	}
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

/**
 * Looks up the session for a token; deletes expired ones and slides the expiry when needed.
 * Characters of a campaign that is not active get null (signed out until it is active again).
 */
export function validateSessionToken(
	token: string,
	activeCampaignId: string | null
): { user: SessionUser; expiresAt: Date; renewed: boolean } | null {
	const db = getDb();
	const id = sessionIdFromToken(token);
	const row = db
		.select({
			userId: users.id,
			username: users.username,
			displayName: users.displayName,
			role: users.role,
			campaignId: users.campaignId,
			expiresAt: sessions.expiresAt
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.id, id))
		.get();
	if (!row || !canUseActiveCampaign(row, activeCampaignId)) return null;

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
		user: {
			id: row.userId,
			username: row.username,
			displayName: row.displayName,
			role: row.role,
			campaignId: row.campaignId
		},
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
