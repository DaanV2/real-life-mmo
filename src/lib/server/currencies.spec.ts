import type { AppEvent } from '#lib/platform/events.ts';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('./db', () => ({ getDb: () => holder.db }));
const emit = vi.hoisted(() => vi.fn<(event: AppEvent) => void>());
vi.mock('./events', () => ({ emit }));

import {
	addPreset,
	createCurrency,
	deleteCurrency,
	findCurrency,
	getCoins,
	listCurrencies,
	seedCurrencies,
	setCoin,
	updateCurrency,
	writeCoin
} from './currencies';
import { getTradeView, setCoinOffer, setLocked, startTrade } from './trades';

const { campaigns, characterCoins, characters, tradeCoinOffers, users } = schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let otherCampaignId: string;
let alice: string;
let bob: string;
let gold: string;
let foreignGold: string;

const addCampaign = (name: string) =>
	db.insert(campaigns).values({ name, templateId: 'dnd5e', inviteCode: name }).returning().get().id;

function addUser(name: string, role: schema.Role = 'player', campaign = campaignId): string {
	const id = crypto.randomUUID();
	db.insert(users)
		.values({
			id,
			username: name,
			passwordHash: 'x',
			role,
			campaignId: role === 'player' ? campaign : null
		})
		.run();
	if (role === 'player') {
		db.insert(characters).values({ userId: id, completedAt: new Date() }).run();
	}
	return id;
}

const names = (campaign = campaignId) => listCurrencies(campaign).map((coin) => coin.name);
const idOf = (name: string) => listCurrencies(campaignId).find((coin) => coin.name === name)!.id;

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;

	campaignId = addCampaign('one');
	otherCampaignId = addCampaign('two');
	seedCurrencies(db, campaignId);
	seedCurrencies(db, otherCampaignId);
	gold = listCurrencies(campaignId)[0].id;
	foreignGold = listCurrencies(otherCampaignId)[0].id;
	alice = addUser('alice');
	bob = addUser('bob');
	emit.mockClear();
});

describe('coin types', () => {
	it('seeds Gold and lists most valuable first, ties by name', () => {
		expect(names()).toEqual(['Gold']);
		createCurrency(campaignId, { name: 'Gem', abbreviation: '', value: 500 });
		createCurrency(campaignId, { name: 'Bit', abbreviation: '', value: 1 });
		expect(names()).toEqual(['Gem', 'Bit', 'Gold']);
	});

	it('keeps names unique within a campaign only', () => {
		const silver = { name: 'Silver', abbreviation: 'sp', value: 1 };
		const exists = { ok: false, error: 'currency_exists' };
		expect(createCurrency(campaignId, silver)).toEqual({ ok: true });
		expect(createCurrency(campaignId, silver)).toEqual(exists);
		expect(createCurrency(otherCampaignId, silver)).toEqual({ ok: true });
		expect(updateCurrency(campaignId, gold, silver)).toEqual(exists);
		// Keeping your own name is not a clash.
		expect(updateCurrency(campaignId, gold, { name: 'Gold', abbreviation: 'g', value: 2 })).toEqual(
			{ ok: true }
		);
	});

	it('cannot reach the coins of another campaign', () => {
		const missing = { ok: false, error: 'currency_missing' };
		const input = { name: 'X', abbreviation: '', value: 1 };
		expect(findCurrency(campaignId, foreignGold)).toBeUndefined();
		expect(updateCurrency(campaignId, foreignGold, input)).toEqual(missing);
		expect(deleteCurrency(campaignId, foreignGold)).toEqual(missing);
		expect(setCoin(campaignId, alice, foreignGold, 5)).toEqual(missing);
		expect(getCoins(alice)).toEqual({});
		expect(findCurrency(otherCampaignId, foreignGold)?.name).toBe('Gold');
		expect(emit).not.toHaveBeenCalled();
	});

	it('adds only the preset coins that are missing, leaving existing ones alone', () => {
		expect(addPreset(campaignId, 'dnd')).toEqual({ ok: true });
		expect(addPreset(campaignId, 'dnd')).toEqual({ ok: true });
		expect(names()).toEqual(['Platinum', 'Electrum', 'Silver', 'Copper', 'Gold']);
		expect(findCurrency(campaignId, gold)?.value).toBe(1);
		expect(names(otherCampaignId)).toEqual(['Gold']);
		expect(addPreset(campaignId, 'nope')).toEqual({ ok: false, error: 'currency_missing' });
	});

	it('refreshes only the players of that campaign', () => {
		addUser('gm', 'gm');
		addUser('stranger', 'player', otherCampaignId);
		createCurrency(campaignId, { name: 'Gem', abbreviation: '', value: 5 });
		expect(new Set(emit.mock.calls.map(([event]) => event.userId))).toEqual(new Set([alice, bob]));
	});
});

describe('balances', () => {
	it('replaces the balance and drops the row at zero or below', () => {
		setCoin(campaignId, alice, gold, 10);
		setCoin(campaignId, alice, gold, 4);
		expect(getCoins(alice)).toEqual({ [gold]: 4 });
		setCoin(campaignId, alice, gold, 0);
		expect(db.select().from(characterCoins).all()).toEqual([]);
		writeCoin(db, alice, gold, 3);
		writeCoin(db, alice, gold, -1);
		expect(db.select().from(characterCoins).all()).toEqual([]);
	});
});

describe('deleteCurrency', () => {
	it('removes balances and offers in that coin only, and clears the locks', () => {
		createCurrency(campaignId, { name: 'Gem', abbreviation: '', value: 5 });
		const gem = idOf('Gem');
		setCoin(campaignId, alice, gold, 10);
		setCoin(campaignId, alice, gem, 2);
		setCoin(otherCampaignId, bob, foreignGold, 1);
		startTrade(campaignId, alice, bob);
		setCoinOffer(alice, gold, 5);
		setCoinOffer(alice, gem, 1);
		setLocked(alice, true);
		setLocked(bob, true);

		expect(deleteCurrency(campaignId, gold)).toEqual({ ok: true });
		expect(getCoins(alice)).toEqual({ [gem]: 2 });
		expect(getCoins(bob)).toEqual({ [foreignGold]: 1 });
		expect(db.select().from(tradeCoinOffers).all()).toMatchObject([{ currencyId: gem }]);
		expect(getTradeView(alice)!.mine.locked).toBe(false);
		expect(getTradeView(bob)!.mine.locked).toBe(false);
	});

	it('leaves a trade that did not offer it locked, and may remove the last coin', () => {
		startTrade(campaignId, alice, bob);
		setLocked(alice, true);
		expect(deleteCurrency(campaignId, gold)).toEqual({ ok: true });
		expect(getTradeView(alice)!.mine.locked).toBe(true);
		expect(names()).toEqual([]);
		expect(deleteCurrency(campaignId, gold)).toEqual({ ok: false, error: 'currency_missing' });
	});
});
