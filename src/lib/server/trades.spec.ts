import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('./db', () => ({ getDb: () => holder.db }));

import { deleteCurrency, getCoins, setCoin } from './currencies';
import {
	clearItemIcon,
	createItem,
	deleteItem,
	giveItem,
	listEquipped,
	listInventory,
	setEquipped,
	setQuantity,
	takeItem,
	updateItem
} from './items';
import {
	acceptTrade,
	cancelTrade,
	getTradeView,
	listOpenTrades,
	setCoinOffer,
	setItemOffer,
	setLocked,
	startTrade
} from './trades';

const { campaigns, characters, currencies, inventoryEntries, items, users } = schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let alice: string;
let bob: string;
let carol: string;
let sword: string;
let potion: string;
let gp: string;
let sp: string;

function addPlayer(name: string): string {
	const id = crypto.randomUUID();
	db.insert(users)
		.values({ id, username: name, displayName: name, passwordHash: 'x', campaignId })
		.run();
	db.insert(characters).values({ userId: id, completedAt: new Date() }).run();
	setCoin(campaignId, id, gp, 20);
	return id;
}

const owned = (userId: string, itemId: string) =>
	db
		.select()
		.from(inventoryEntries)
		.where(and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId)))
		.get()?.quantity ?? 0;
const goldOf = (userId: string) => getCoins(userId)[gp] ?? 0;

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;

	campaignId = db
		.insert(campaigns)
		.values({ name: 'C', templateId: 'dnd5e', inviteCode: 'ABC' })
		.returning()
		.get().id;
	gp = db.insert(currencies).values({ campaignId, name: 'Gold', value: 10 }).returning().get().id;
	sp = db.insert(currencies).values({ campaignId, name: 'Silver', value: 1 }).returning().get().id;
	alice = addPlayer('alice');
	bob = addPlayer('bob');
	carol = addPlayer('carol');
	sword = db.insert(items).values({ campaignId, name: 'Sword' }).returning().get().id;
	potion = db.insert(items).values({ campaignId, name: 'Potion' }).returning().get().id;
	giveItem(campaignId, alice, sword, 1);
	giveItem(campaignId, alice, potion, 2);
	giveItem(campaignId, bob, potion, 1);
});

function lockAndAccept(...users: string[]) {
	for (const u of users) expect(setLocked(u, true)).toEqual({ ok: true });
	for (const u of users) expect(acceptTrade(u).ok).toBe(true);
}

describe('equipped and icons', () => {
	it('toggles equipped only on held items and lists them with their icon url', () => {
		db.update(items).set({ icon: 'u-aa.png' }).where(eq(items.id, sword)).run();
		expect(setEquipped(campaignId, alice, sword, true)).toEqual({ ok: true });
		expect(setEquipped(campaignId, bob, sword, true)).toEqual({ ok: false, error: 'item_missing' });
		expect(listEquipped(alice)).toEqual([
			{ itemId: sword, name: 'Sword', icon: '/uploads/item-icons/u-aa.png' }
		]);
		expect(listEquipped(bob)).toEqual([]);
		expect(setEquipped(campaignId, alice, sword, false)).toEqual({ ok: true });
		expect(listEquipped(alice)).toEqual([]);
	});

	it('clears an icon from every item that used it', () => {
		db.update(items).set({ icon: 'u-aa.png' }).where(eq(items.id, sword)).run();
		clearItemIcon(campaignId, 'u-aa.png');
		expect(listInventory(alice).every((row) => row.icon === null)).toBe(true);
	});

	it('updateItem leaves the icon alone unless one is given', () => {
		updateItem(campaignId, sword, { name: 'Sword', description: '', icon: 'u-bb.png' });
		updateItem(campaignId, sword, { name: 'Sword', description: 'sharp' });
		expect(db.select().from(items).where(eq(items.id, sword)).get()!.icon).toBe('u-bb.png');
		updateItem(campaignId, sword, { name: 'Sword', description: 'sharp', icon: null });
		expect(db.select().from(items).where(eq(items.id, sword)).get()!.icon).toBeNull();
	});
});

describe('trade monitor', () => {
	it('lists open trades with both offers and drops finished ones', () => {
		startTrade(campaignId, alice, bob);
		setItemOffer(alice, sword, 1);
		setCoinOffer(bob, gp, 4);
		const [row] = listOpenTrades(campaignId);
		expect(row.initiator).toMatchObject({ name: 'alice', coins: [] });
		expect(row.initiator.items.map((i) => i.name)).toEqual(['Sword']);
		expect(row.partner.coins).toMatchObject([{ name: 'Gold', amount: 4 }]);
		cancelTrade(alice);
		expect(listOpenTrades(campaignId)).toEqual([]);
	});
});

describe('trades', () => {
	it('swaps items and coins atomically once both accepted', () => {
		expect(startTrade(campaignId, alice, bob)).toEqual({ ok: true });
		expect(setItemOffer(alice, sword, 1)).toEqual({ ok: true });
		expect(setCoinOffer(bob, gp, 7)).toEqual({ ok: true });
		lockAndAccept(alice, bob);

		expect(owned(alice, sword)).toBe(0);
		expect(owned(bob, sword)).toBe(1);
		expect(goldOf(alice)).toBe(27);
		expect(goldOf(bob)).toBe(13);
		expect(getTradeView(alice)).toBeNull();
	});

	it('does not move anything until both accept, and offer changes clear locks', () => {
		startTrade(campaignId, alice, bob);
		setItemOffer(alice, sword, 1);
		setLocked(alice, true);
		setLocked(bob, true);
		expect(acceptTrade(alice)).toEqual({ ok: true });
		expect(owned(alice, sword)).toBe(1);

		setCoinOffer(bob, gp, 1);
		const view = getTradeView(alice)!;
		expect(view.mine).toMatchObject({ locked: false, accepted: false });
		expect(view.theirs.locked).toBe(false);
		expect(acceptTrade(alice)).toEqual({ ok: false, error: 'trade_not_locked' });
	});

	it('rejects offering more than you own', () => {
		startTrade(campaignId, alice, bob);
		expect(setItemOffer(alice, sword, 2)).toEqual({ ok: false, error: 'not_enough' });
		expect(setItemOffer(alice, potion, 3)).toEqual({ ok: false, error: 'not_enough' });
		expect(setCoinOffer(alice, gp, 21)).toEqual({ ok: false, error: 'not_enough' });
	});

	it('is safe against double spending the same item in a second trade', () => {
		// Alice cannot be in two trades, so she cannot promise the sword twice...
		startTrade(campaignId, alice, bob);
		expect(startTrade(campaignId, alice, carol)).toEqual({ ok: false, error: 'trade_busy' });
		expect(startTrade(campaignId, carol, bob)).toEqual({ ok: false, error: 'trade_busy' });
	});

	it('re-checks holdings at accept time (GM takes the item mid-trade)', () => {
		startTrade(campaignId, alice, bob);
		setItemOffer(alice, sword, 1);
		setCoinOffer(bob, gp, 5);
		setLocked(alice, true);
		setLocked(bob, true);
		acceptTrade(alice);

		expect(takeItem(campaignId, alice, sword, 1)).toEqual({ ok: true });
		expect(acceptTrade(bob)).toEqual({ ok: false, error: 'trade_failed' });

		// Nothing moved and the agreement was cleared; the trade is still open.
		expect(goldOf(bob)).toBe(20);
		expect(goldOf(alice)).toBe(20);
		expect(owned(bob, sword)).toBe(0);
		expect(getTradeView(bob)!.mine).toMatchObject({ locked: false, accepted: false });
	});

	it('cannot be completed twice', () => {
		startTrade(campaignId, alice, bob);
		setItemOffer(alice, potion, 2);
		lockAndAccept(alice, bob);
		expect(acceptTrade(alice)).toEqual({ ok: false, error: 'trade_missing' });
		expect(owned(bob, potion)).toBe(3);
		expect(owned(alice, potion)).toBe(0);
	});

	it('refuses an empty deal and lets either side cancel', () => {
		startTrade(campaignId, alice, bob);
		setLocked(alice, true);
		setLocked(bob, true);
		acceptTrade(alice);
		expect(acceptTrade(bob)).toEqual({ ok: false, error: 'trade_empty' });
		expect(cancelTrade(bob)).toEqual({ ok: true });
		expect(getTradeView(alice)).toBeNull();
		expect(startTrade(campaignId, alice, bob)).toEqual({ ok: true });
	});

	it('trades several coin types at once and rejects foreign or missing coins', () => {
		setCoin(campaignId, alice, sp, 5);
		startTrade(campaignId, alice, bob);
		expect(setCoinOffer(alice, gp, 3)).toEqual({ ok: true });
		expect(setCoinOffer(alice, sp, 5)).toEqual({ ok: true });
		expect(setCoinOffer(bob, sp, 1)).toEqual({ ok: false, error: 'not_enough' });
		expect(setCoinOffer(bob, 'nope', 1)).toEqual({ ok: false, error: 'currency_missing' });
		expect(getTradeView(bob)!.theirs.coins.map((c) => [c.name, c.amount])).toEqual([
			['Gold', 3],
			['Silver', 5]
		]);
		lockAndAccept(alice, bob);
		expect(getCoins(bob)).toEqual({ [gp]: 23, [sp]: 5 });
		expect(getCoins(alice)).toEqual({ [gp]: 17 });
	});

	it('deleting a coin type clears locks on trades that offered it', () => {
		startTrade(campaignId, alice, bob);
		setCoinOffer(alice, gp, 2);
		setLocked(alice, true);
		expect(deleteCurrency(campaignId, gp)).toEqual({ ok: true });
		expect(getTradeView(alice)!.mine).toMatchObject({ locked: false, coins: [] });
		expect(getCoins(alice)).toEqual({});
	});

	it('rejects trading with yourself or a stranger', () => {
		expect(startTrade(campaignId, alice, alice)).toEqual({ ok: false, error: 'trade_partner' });
		expect(startTrade(campaignId, alice, 'nobody')).toEqual({ ok: false, error: 'trade_partner' });
	});
});

describe('player items', () => {
	it('lets a player edit or delete only their own item while nobody else holds it', () => {
		const made = createItem(campaignId, { name: 'Lute', description: '' }, alice);
		if (!made.ok) throw new Error('create failed');
		giveItem(campaignId, alice, made.id, 1);
		const input = { name: 'Fine lute', description: 'nice' };

		expect(updateItem(campaignId, made.id, input, bob)).toEqual({
			ok: false,
			error: 'item_locked'
		});
		expect(updateItem(campaignId, made.id, input, alice)).toEqual({ ok: true });
		// A GM-made item is never a player's to edit.
		expect(updateItem(campaignId, sword, input, alice)).toEqual({
			ok: false,
			error: 'item_locked'
		});

		giveItem(campaignId, bob, made.id, 1);
		expect(updateItem(campaignId, made.id, input, alice)).toEqual({
			ok: false,
			error: 'item_locked'
		});
		expect(deleteItem(campaignId, made.id, alice)).toEqual({ ok: false, error: 'item_locked' });
		expect(updateItem(campaignId, made.id, input)).toEqual({ ok: true });

		setQuantity(campaignId, bob, made.id, 0);
		expect(deleteItem(campaignId, made.id, alice)).toEqual({ ok: true });
		expect(listInventory(alice).map((row) => row.name)).not.toContain('Fine lute');
	});

	it('treats an item offered in a trade as held by the offerer', () => {
		const made = createItem(campaignId, { name: 'Lute', description: '' }, alice);
		if (!made.ok) throw new Error('create failed');
		giveItem(campaignId, bob, made.id, 1);
		startTrade(campaignId, bob, carol);
		setItemOffer(bob, made.id, 1);
		setQuantity(campaignId, bob, made.id, 0);
		expect(deleteItem(campaignId, made.id, alice)).toEqual({ ok: false, error: 'item_locked' });
	});

	it('setQuantity sets, removes and bounds a stack', () => {
		expect(setQuantity(campaignId, alice, potion, 5)).toEqual({ ok: true });
		expect(owned(alice, potion)).toBe(5);
		expect(setQuantity(campaignId, alice, potion, 0)).toEqual({ ok: true });
		expect(owned(alice, potion)).toBe(0);
		expect(setQuantity(campaignId, alice, potion, 10000)).toEqual({ ok: false, error: 'quantity' });
		expect(setQuantity(campaignId, alice, 'nope', 1)).toEqual({ ok: false, error: 'item_missing' });
	});
});
