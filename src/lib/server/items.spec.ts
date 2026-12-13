import type { AppEvent } from '#lib/platform/events.ts';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('./db', () => ({ getDb: () => holder.db }));
const emit = vi.hoisted(() => vi.fn<(event: AppEvent) => void>());
vi.mock('./events', () => ({ emit }));

import {
	canEditItem,
	clearItemIcon,
	createItem,
	deleteItem,
	findItem,
	giveItem,
	listInventory,
	listItems,
	setEquipped,
	setQuantity,
	takeItem,
	updateItem
} from './items';
import {
	acceptTrade,
	cancelTrade,
	getTradeView,
	setItemOffer,
	setLocked,
	startTrade
} from './trades';

const { campaigns, characters, items, tradeOffers, users } = schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let otherCampaignId: string;
let alice: string;
let bob: string;

const addCampaign = (name: string) =>
	db.insert(campaigns).values({ name, templateId: 'dnd5e', inviteCode: name }).returning().get().id;

function addPlayer(name: string): string {
	const id = crypto.randomUUID();
	db.insert(users)
		.values({ id, username: name, displayName: name, passwordHash: 'x', campaignId })
		.run();
	db.insert(characters).values({ userId: id, completedAt: new Date() }).run();
	return id;
}

function make(name: string, createdBy: string | null = null, campaign = campaignId): string {
	const made = createItem(campaign, { name, description: '' }, createdBy);
	if (!made.ok) throw new Error(made.error);
	return made.id;
}

const quantities = (userId: string) =>
	Object.fromEntries(listInventory(userId).map((row) => [row.itemId, row.quantity]));

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;

	campaignId = addCampaign('one');
	otherCampaignId = addCampaign('two');
	alice = addPlayer('alice');
	bob = addPlayer('bob');
	emit.mockClear();
});

describe('library', () => {
	it('keeps names unique within a campaign only', () => {
		const sword = make('Sword');
		expect(createItem(campaignId, { name: 'Sword', description: '' })).toEqual({
			ok: false,
			error: 'item_exists'
		});
		const shield = make('Shield');
		expect(updateItem(campaignId, shield, { name: 'Sword', description: '' })).toEqual({
			ok: false,
			error: 'item_exists'
		});
		// Keeping your own name is not a clash.
		expect(updateItem(campaignId, sword, { name: 'Sword', description: 'x' })).toEqual({
			ok: true
		});
		expect(createItem(otherCampaignId, { name: 'Sword', description: '' }).ok).toBe(true);
	});

	it('does not let one campaign see or touch the items of another', () => {
		const foreign = make('Relic', null, otherCampaignId);
		const missing = { ok: false, error: 'item_missing' };
		expect(findItem(campaignId, foreign)).toBeUndefined();
		expect(listItems(campaignId)).toEqual([]);
		expect(updateItem(campaignId, foreign, { name: 'Mine', description: '' })).toEqual(missing);
		expect(deleteItem(campaignId, foreign)).toEqual(missing);
		expect(setQuantity(campaignId, alice, foreign, 1)).toEqual(missing);
		expect(findItem(otherCampaignId, foreign)?.name).toBe('Relic');
		expect(emit).not.toHaveBeenCalled();
	});

	it('clears a shared icon file from items of every campaign (uploads are not per campaign)', () => {
		const here = make('A');
		const there = make('B', null, otherCampaignId);
		db.update(items).set({ icon: 'u-aa.png' }).run();
		clearItemIcon(campaignId, 'u-aa.png');
		expect(findItem(campaignId, here)!.icon).toBeNull();
		expect(findItem(otherCampaignId, there)!.icon).toBeNull();
	});
});

describe('player ownership', () => {
	it('allows the maker only, while nobody else holds it', () => {
		const lute = make('Lute', alice);
		const gmItem = make('Sword');
		const row = () => findItem(campaignId, lute)!;
		const locked = { ok: false, error: 'item_locked' };
		expect(canEditItem(row(), alice)).toBe(true);
		expect(canEditItem(row(), bob)).toBe(false);
		expect(canEditItem(findItem(campaignId, gmItem)!, alice)).toBe(false);
		expect(deleteItem(campaignId, lute, bob)).toEqual(locked);
		expect(deleteItem(campaignId, gmItem, alice)).toEqual(locked);

		giveItem(campaignId, alice, lute, 1);
		giveItem(campaignId, bob, lute, 1);
		expect(canEditItem(row(), alice)).toBe(false);
		expect(listInventory(alice)[0].editable).toBe(false);
		takeItem(campaignId, bob, lute, 1);
		expect(listInventory(alice)[0].editable).toBe(true);
		expect(deleteItem(campaignId, lute, alice)).toEqual({ ok: true });
		expect(listInventory(alice)).toEqual([]);
	});

	it('turns the item of a removed maker into a GM item', () => {
		const lute = make('Lute', alice);
		db.delete(users).where(eq(users.id, alice)).run();
		expect(findItem(campaignId, lute)!.createdBy).toBeNull();
	});

	// Offers of finished trades stay in the table as history; they must not count as holding.
	it('is editable again after another player offered it in a cancelled trade', () => {
		const lute = make('Lute', alice);
		giveItem(campaignId, bob, lute, 1);
		startTrade(campaignId, bob, alice);
		setItemOffer(bob, lute, 1);
		cancelTrade(bob);
		takeItem(campaignId, bob, lute, 1);

		expect(db.select().from(tradeOffers).all()).toHaveLength(1);
		expect(deleteItem(campaignId, lute, alice)).toEqual({ ok: true });
	});

	it('is editable again after it was traded away and returned', () => {
		const lute = make('Lute', alice);
		giveItem(campaignId, alice, lute, 1);
		for (const [from, to] of [
			[alice, bob],
			[bob, alice]
		]) {
			startTrade(campaignId, from, to);
			setItemOffer(from, lute, 1);
			setLocked(from, true);
			setLocked(to, true);
			acceptTrade(from);
			acceptTrade(to);
		}
		expect(quantities(alice)).toEqual({ [lute]: 1 });
		expect(quantities(bob)).toEqual({});
		expect(listInventory(alice)[0].editable).toBe(true);
	});

	const offerAndAgree = () => {
		const lute = make('Potion of healing', alice);
		giveItem(campaignId, alice, lute, 1);
		startTrade(campaignId, alice, bob);
		setItemOffer(alice, lute, 1);
		setLocked(alice, true);
		setLocked(bob, true);
		acceptTrade(bob);
		return lute;
	};

	it('unlocks both sides when an item on the table is changed', () => {
		const lute = offerAndAgree();
		vi.mocked(emit).mockClear();

		expect(updateItem(campaignId, lute, { name: 'Rock', description: '' }, alice)).toEqual({
			ok: true
		});
		expect(getTradeView(bob)!.mine).toMatchObject({ locked: false, accepted: false });
		expect(acceptTrade(alice)).toEqual({ ok: false, error: 'trade_not_locked' });
		// The partner holds no copy of the item but still has to hear about it.
		expect(emit).toHaveBeenCalledWith({ type: 'trade.updated', campaignId, userId: bob });
	});

	it('unlocks both sides when the icon of an offered item is deleted', () => {
		const lute = offerAndAgree();
		updateItem(campaignId, lute, { name: 'Potion of healing', description: '', icon: 'a.png' });
		setLocked(alice, true);
		setLocked(bob, true);
		vi.mocked(emit).mockClear();

		clearItemIcon(campaignId, 'a.png');
		expect(getTradeView(bob)!.mine.locked).toBe(false);
		expect(emit).toHaveBeenCalledWith({ type: 'trade.updated', campaignId, userId: bob });
	});

	it('keeps the agreement when a save changes nothing', () => {
		const lute = offerAndAgree();
		updateItem(campaignId, lute, { name: 'Potion of healing', description: '' }, alice);
		expect(getTradeView(bob)!.mine).toMatchObject({ locked: true, accepted: true });
	});
});

describe('quantities', () => {
	it('adds to one stack up to the maximum and rejects the overflow whole', () => {
		const arrow = make('Arrow');
		expect(giveItem(campaignId, alice, arrow, 9998)).toEqual({ ok: true });
		expect(giveItem(campaignId, alice, arrow, 2)).toEqual({ ok: false, error: 'quantity' });
		expect(giveItem(campaignId, alice, arrow, 1)).toEqual({ ok: true });
		expect(quantities(alice)).toEqual({ [arrow]: 9999 });
	});

	it('never takes more than is held and removes an emptied stack', () => {
		const arrow = make('Arrow');
		const notEnough = { ok: false, error: 'not_enough' };
		giveItem(campaignId, alice, arrow, 3);
		expect(takeItem(campaignId, alice, arrow, 4)).toEqual(notEnough);
		expect(takeItem(campaignId, bob, arrow, 1)).toEqual(notEnough);
		expect(takeItem(campaignId, alice, arrow, 2)).toEqual({ ok: true });
		expect(quantities(alice)).toEqual({ [arrow]: 1 });
		expect(takeItem(campaignId, alice, arrow, 1)).toEqual({ ok: true });
		expect(quantities(alice)).toEqual({});
		expect(setEquipped(campaignId, alice, arrow, true)).toEqual({
			ok: false,
			error: 'item_missing'
		});
	});

	it('only emits when something changed', () => {
		const arrow = make('Arrow');
		takeItem(campaignId, alice, arrow, 1);
		setQuantity(campaignId, alice, arrow, 10000);
		expect(emit).not.toHaveBeenCalled();
		giveItem(campaignId, alice, arrow, 1);
		expect(emit).toHaveBeenCalledExactlyOnceWith({
			type: 'character.updated',
			campaignId,
			userId: alice
		});
	});
});

describe('deleteItem', () => {
	it('removes stacks and offers, clears locks and tells the holders', () => {
		const arrow = make('Arrow');
		giveItem(campaignId, alice, arrow, 2);
		startTrade(campaignId, alice, bob);
		setItemOffer(alice, arrow, 1);
		setLocked(alice, true);
		setLocked(bob, true);
		emit.mockClear();

		expect(deleteItem(campaignId, arrow)).toEqual({ ok: true });
		expect(listInventory(alice)).toEqual([]);
		expect(db.select().from(tradeOffers).all()).toEqual([]);
		expect(getTradeView(alice)!.mine.locked).toBe(false);
		expect(getTradeView(bob)!.mine.locked).toBe(false);
		expect(emit.mock.calls.map(([event]) => [event.type, event.userId])).toEqual([
			['character.updated', alice],
			['trade.updated', alice],
			// Bob holds none of it, but their lock was removed.
			['character.updated', bob],
			['trade.updated', bob]
		]);
	});
});
