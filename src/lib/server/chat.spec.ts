import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('./db', () => ({ getDb: () => holder.db }));
const emit = vi.hoisted(() => vi.fn());
vi.mock('./events', () => ({ emit }));

import {
	countUnread,
	findContact,
	listContacts,
	listConversation,
	markConversationRead,
	sendMessage
} from './chat';

const { campaigns, chatMessages, users } = schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let otherCampaignId: string;
let gm: string;
let tv: string;
let alice: string;
let bob: string;
let stranger: string;

const addCampaign = (name: string) =>
	db.insert(campaigns).values({ name, templateId: 'dnd5e', inviteCode: name }).returning().get().id;

function addUser(name: string, role: schema.Role, campaign: string | null): string {
	const id = crypto.randomUUID();
	db.insert(users)
		.values({ id, username: name, passwordHash: 'x', role, campaignId: campaign })
		.run();
	return id;
}

/** Inserts at a fixed time, so ordering does not depend on the clock. */
function at(ms: number, from: string, to: string, body: string, campaign = campaignId) {
	db.insert(chatMessages)
		.values({ campaignId: campaign, fromUserId: from, toUserId: to, body, createdAt: new Date(ms) })
		.run();
}

const ids = (selfId: string) => listContacts(campaignId, selfId).map((c) => c.id);

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;

	campaignId = addCampaign('one');
	otherCampaignId = addCampaign('two');
	gm = addUser('gm', 'gm', null);
	tv = addUser('tv', 'display', null);
	alice = addUser('alice', 'player', campaignId);
	bob = addUser('bob', 'player', campaignId);
	stranger = addUser('stranger', 'player', otherCampaignId);
	emit.mockClear();
});

describe('contacts', () => {
	it('offers the GM and fellow players, never yourself, the TV or another campaign', () => {
		expect(ids(alice).sort()).toEqual([gm, bob].sort());
		expect(ids(gm).sort()).toEqual([alice, bob].sort());
		for (const other of [alice, tv, stranger, 'nobody']) {
			expect(findContact(campaignId, alice, other)).toBeUndefined();
		}
		expect(findContact(campaignId, gm, stranger)).toBeUndefined();
		expect(findContact(campaignId, alice, gm)).toEqual({ id: gm, name: 'gm', role: 'gm' });
	});

	it('orders by latest message and shows its text', () => {
		// Nobody has written yet, so by name.
		expect(ids(alice)).toEqual([bob, gm]);
		at(1000, alice, gm, 'first');
		at(2000, bob, alice, 'second');
		expect(listContacts(campaignId, alice).map((c) => [c.id, c.lastMessage])).toEqual([
			[bob, 'second'],
			[gm, 'first']
		]);
	});
});

describe('conversations', () => {
	it('shows only the two participants, in this campaign', () => {
		at(2000, bob, alice, 'reply');
		at(1000, alice, bob, 'hi');
		at(3000, alice, gm, 'secret');
		at(4000, gm, alice, 'elsewhere', otherCampaignId);

		expect(listConversation(campaignId, alice, bob).map((m) => [m.body, m.mine])).toEqual([
			['hi', true],
			['reply', false]
		]);
		expect(listConversation(campaignId, bob, gm)).toEqual([]);
		expect(listConversation(campaignId, alice, gm).map((m) => m.body)).toEqual(['secret']);
		expect(listContacts(campaignId, alice).find((c) => c.id === gm)).toMatchObject({
			unread: 0,
			lastMessage: 'secret'
		});
		expect(countUnread(campaignId, alice)).toBe(1);
	});

	it('counts and reads only what was sent to you', () => {
		at(1000, alice, bob, 'a');
		at(2000, alice, bob, 'b');
		at(3000, gm, bob, 'c');
		expect(countUnread(campaignId, bob)).toBe(3);
		expect(countUnread(campaignId, alice)).toBe(0);
		expect(listContacts(campaignId, bob).find((c) => c.id === alice)?.unread).toBe(2);

		// The sender opening the conversation must not mark their own messages read.
		expect(markConversationRead(campaignId, alice, bob)).toBe(0);
		expect(markConversationRead(otherCampaignId, bob, alice)).toBe(0);
		expect(markConversationRead(campaignId, bob, alice)).toBe(2);
		expect(markConversationRead(campaignId, bob, alice)).toBe(0);
		expect(countUnread(campaignId, bob)).toBe(1);
	});

	it('stores a sent message and notifies with both users', () => {
		sendMessage(campaignId, alice, bob, 'yo');
		expect(listConversation(campaignId, bob, alice).map((m) => m.body)).toEqual(['yo']);
		expect(emit).toHaveBeenCalledExactlyOnceWith({
			type: 'chat.message',
			campaignId,
			userId: bob,
			fromUserId: alice
		});
	});

	// sendMessage trusts its caller: the contact rule is enforced by the route via findContact().
	it('does not check the recipient itself', () => {
		sendMessage(campaignId, alice, tv, 'boo');
		expect(countUnread(campaignId, tv)).toBe(1);
	});

	it('removes messages with their sender', () => {
		at(1000, alice, bob, 'a');
		db.delete(users).where(eq(users.id, alice)).run();
		expect(countUnread(campaignId, bob)).toBe(0);
	});
});
