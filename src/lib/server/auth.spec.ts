import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('./db', () => ({ getDb: () => holder.db }));

import {
	NameTakenError,
	countUsers,
	createCharacterUser,
	createSession,
	createUser,
	findCharacterUser,
	findLoginUser,
	findStaffUser,
	invalidateSession,
	validateSessionToken,
	verifyPassword
} from './auth';
import { SESSION_TTL_MS } from './session-token';

const { campaigns, sessions, users } = schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let otherCampaignId: string;

const addCampaign = (name: string) =>
	db.insert(campaigns).values({ name, templateId: 'dnd5e', inviteCode: name }).returning().get().id;

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;

	campaignId = addCampaign('one');
	otherCampaignId = addCampaign('two');
});

afterEach(() => vi.useRealTimers());

describe('passwords', () => {
	it('stores an argon2 hash that only the right password verifies', async () => {
		const user = await createUser('gm', 'correct horse', 'gm');
		expect(user.passwordHash).toMatch(/^\$argon2/);
		expect(user.passwordHash).not.toContain('correct horse');
		expect(await verifyPassword(user.passwordHash, 'correct horse')).toBe(true);
		expect(await verifyPassword(user.passwordHash, 'wrong horse')).toBe(false);
	});
});

describe('names', () => {
	it('treats staff names case-insensitively and keeps them unique', async () => {
		await createUser(' GM ', 'password', 'gm');
		expect(findStaffUser('Gm')?.username).toBe('gm');
		await expect(createUser('gm', 'password', 'display')).rejects.toThrow();
		expect(countUsers()).toBe(1);
	});

	it('keeps character names unique per campaign, ignoring case and spacing', async () => {
		const aria = await createCharacterUser(campaignId, '  Aria   Dawn ', 'password');
		expect(aria).toMatchObject({ username: 'aria dawn', displayName: 'Aria Dawn', role: 'player' });
		await expect(createCharacterUser(campaignId, 'ARIA DAWN', 'password')).rejects.toThrow(
			NameTakenError
		);
		await createCharacterUser(otherCampaignId, 'Aria Dawn', 'password');
		expect(findCharacterUser(campaignId, 'aria dawn')?.id).toBe(aria.id);
	});

	it('refuses a character named like a staff account', async () => {
		await createUser('gm', 'password', 'gm');
		await expect(createCharacterUser(campaignId, 'GM', 'password')).rejects.toThrow(NameTakenError);
	});

	it('resolves a login to staff or to a character of the active campaign only', async () => {
		const gm = await createUser('gm', 'password', 'gm');
		const aria = await createCharacterUser(campaignId, 'Aria', 'password');
		expect(findLoginUser('GM', null)?.id).toBe(gm.id);
		expect(findLoginUser('aria', campaignId)?.id).toBe(aria.id);
		expect(findLoginUser('aria', otherCampaignId)).toBeUndefined();
		expect(findLoginUser('aria', null)).toBeUndefined();
	});

	it('reports a lost sign-up race as a taken name', async () => {
		// Both pass the lookup before either inserts, so the unique index has to catch it.
		const results = await Promise.allSettled([
			createCharacterUser(campaignId, 'Aria', 'password'),
			createCharacterUser(campaignId, 'aria', 'password')
		]);
		expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		const lost = results.find((r) => r.status === 'rejected')!;
		expect(lost.reason).toBeInstanceOf(NameTakenError);
	});

	// Staff accounts win at login, so one with a character's name would lock that player out.
	it('refuses a staff account named like a character of any campaign', async () => {
		const aria = await createCharacterUser(campaignId, 'Aria', 'password');
		await expect(createUser(' ARIA ', 'password', 'display')).rejects.toThrow(NameTakenError);
		expect(findLoginUser('Aria', campaignId)?.id).toBe(aria.id);
	});
});

describe('sessions', () => {
	const stored = () => db.select().from(sessions).all();

	it('stores only a hash of the token and returns the user without the password', async () => {
		const gm = await createUser('gm', 'password', 'gm');
		const { token } = createSession(gm.id);
		expect(stored()[0].id).not.toBe(token);
		const session = validateSessionToken(token, null)!;
		expect(session.user).toEqual({
			id: gm.id,
			username: 'gm',
			displayName: 'gm',
			role: 'gm',
			campaignId: null
		});
		expect(session.renewed).toBe(false);
		// The stored id is not itself a usable token.
		expect(validateSessionToken(stored()[0].id, null)).toBeNull();
		expect(validateSessionToken('nope', null)).toBeNull();
	});

	it('signs a character out while their campaign is not active, keeping the session', async () => {
		const aria = await createCharacterUser(campaignId, 'Aria', 'password');
		const { token } = createSession(aria.id);
		expect(validateSessionToken(token, otherCampaignId)).toBeNull();
		expect(validateSessionToken(token, null)).toBeNull();
		expect(validateSessionToken(token, campaignId)?.user.id).toBe(aria.id);
	});

	it('slides the expiry when half used and deletes it once expired', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));
		const gm = await createUser('gm', 'password', 'gm');
		const { token } = createSession(gm.id);
		const day = 24 * 60 * 60 * 1000;

		vi.setSystemTime(Date.now() + 20 * day);
		const renewed = validateSessionToken(token, null)!;
		expect(renewed.renewed).toBe(true);
		expect(renewed.expiresAt.getTime()).toBe(Date.now() + SESSION_TTL_MS);
		expect(stored()[0].expiresAt).toEqual(renewed.expiresAt);

		vi.setSystemTime(Date.now() + SESSION_TTL_MS);
		expect(validateSessionToken(token, null)).toBeNull();
		expect(stored()).toEqual([]);
	});

	it('ends on logout or when the account is removed', async () => {
		const gm = await createUser('gm', 'password', 'gm');
		const first = createSession(gm.id);
		const second = createSession(gm.id);
		invalidateSession(first.token);
		expect(validateSessionToken(first.token, null)).toBeNull();
		expect(validateSessionToken(second.token, null)).not.toBeNull();
		db.delete(users).where(eq(users.id, gm.id)).run();
		expect(stored()).toEqual([]);
	});
});
