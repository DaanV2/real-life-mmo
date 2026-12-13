import type { Outcome } from '#lib/result.ts';
import { and, asc, eq, inArray } from 'drizzle-orm';
import {
	CURRENCY_PRESETS,
	DEFAULT_COINS,
	sortCoins,
	type CoinType,
	type Coins,
	type CurrencyInput
} from '#lib/domain/currency/currency.ts';
import type { InventoryError } from '#lib/domain/inventory/inventory.ts';
import { getDb, type DbExecutor } from './db';
import {
	characterCoins,
	currencies,
	tradeCoinOffers,
	trades,
	users,
	type Currency
} from './db/schema';
import { emit } from './events';

type Result = Outcome<InventoryError>;

const toCoinType = ({ id, name, abbreviation, value }: Currency): CoinType => ({
	id,
	name,
	abbreviation,
	value
});

/** The campaign's coin types, most valuable first. */
export function listCurrencies(campaignId: string, db: DbExecutor = getDb()): CoinType[] {
	return sortCoins(
		db
			.select()
			.from(currencies)
			.where(eq(currencies.campaignId, campaignId))
			.orderBy(asc(currencies.name))
			.all()
			.map(toCoinType)
	);
}

export function findCurrency(campaignId: string, currencyId: string): CoinType | undefined {
	const row = getDb()
		.select()
		.from(currencies)
		.where(and(eq(currencies.id, currencyId), eq(currencies.campaignId, campaignId)))
		.get();
	return row && toCoinType(row);
}

/**
 * Gives a fresh campaign its starting coin. Synchronous so it can run inside the transaction that
 * creates the campaign.
 */
export function seedCurrencies(
	db: DbExecutor,
	campaignId: string,
	coins: CurrencyInput[] = DEFAULT_COINS
): void {
	for (const coin of coins)
		db.insert(currencies)
			.values({ campaignId, ...coin })
			.run();
}

/** Everyone in the campaign refreshes: a coin was renamed, re-valued or removed. */
function emitCampaign(campaignId: string): void {
	const players = getDb()
		.select({ id: users.id })
		.from(users)
		.where(and(eq(users.campaignId, campaignId), eq(users.role, 'player')))
		.all();
	for (const { id } of players) {
		emit({ type: 'character.updated', campaignId, userId: id });
		emit({ type: 'trade.updated', campaignId, userId: id });
	}
}

function nameTaken(campaignId: string, name: string, exceptId?: string): boolean {
	const clash = getDb()
		.select({ id: currencies.id })
		.from(currencies)
		.where(and(eq(currencies.campaignId, campaignId), eq(currencies.name, name)))
		.get();
	return !!clash && clash.id !== exceptId;
}

export function createCurrency(campaignId: string, input: CurrencyInput): Result {
	if (nameTaken(campaignId, input.name)) return { ok: false, error: 'currency_exists' };
	getDb()
		.insert(currencies)
		.values({ campaignId, ...input })
		.run();
	emitCampaign(campaignId);
	return { ok: true };
}

export function updateCurrency(
	campaignId: string,
	currencyId: string,
	input: CurrencyInput
): Result {
	if (!findCurrency(campaignId, currencyId)) return { ok: false, error: 'currency_missing' };
	if (nameTaken(campaignId, input.name, currencyId)) {
		return { ok: false, error: 'currency_exists' };
	}
	getDb().update(currencies).set(input).where(eq(currencies.id, currencyId)).run();
	emitCampaign(campaignId);
	return { ok: true };
}

/**
 * Deletes a coin type and every balance in it. Open trades that had it on the table lose their
 * locks so nobody accepts a deal that silently changed.
 */
export function deleteCurrency(campaignId: string, currencyId: string): Result {
	if (!findCurrency(campaignId, currencyId)) return { ok: false, error: 'currency_missing' };
	getDb().transaction((tx) => {
		const tradeIds = tx
			.select({ id: tradeCoinOffers.tradeId })
			.from(tradeCoinOffers)
			.where(eq(tradeCoinOffers.currencyId, currencyId))
			.all()
			.map((row) => row.id);
		if (tradeIds.length > 0) {
			tx.update(trades)
				.set({
					initiatorLocked: false,
					partnerLocked: false,
					initiatorAccepted: false,
					partnerAccepted: false,
					updatedAt: new Date()
				})
				.where(and(inArray(trades.id, tradeIds), eq(trades.status, 'open')))
				.run();
		}
		tx.delete(currencies).where(eq(currencies.id, currencyId)).run();
	});
	emitCampaign(campaignId);
	return { ok: true };
}

/** Adds the preset's coins that the campaign does not have yet (matched by name). */
export function addPreset(campaignId: string, presetKey: string): Result {
	const preset = CURRENCY_PRESETS.find((p) => p.key === presetKey);
	if (!preset) return { ok: false, error: 'currency_missing' };
	getDb().transaction((tx) => {
		const have = new Set(listCurrencies(campaignId, tx).map((coin) => coin.name));
		seedCurrencies(
			tx,
			campaignId,
			preset.coins.filter((coin) => !have.has(coin.name))
		);
	});
	emitCampaign(campaignId);
	return { ok: true };
}

/** What a character carries, `currency id -> amount`. */
export function getCoins(userId: string, db: DbExecutor = getDb()): Coins {
	const rows = db.select().from(characterCoins).where(eq(characterCoins.userId, userId)).all();
	return Object.fromEntries(rows.map((row) => [row.currencyId, row.amount]));
}

/** Writes one balance; 0 removes the row. The caller has checked the coin belongs to the campaign. */
export function writeCoin(
	db: DbExecutor,
	userId: string,
	currencyId: string,
	amount: number
): void {
	if (amount <= 0) {
		db.delete(characterCoins)
			.where(and(eq(characterCoins.userId, userId), eq(characterCoins.currencyId, currencyId)))
			.run();
		return;
	}
	db.insert(characterCoins)
		.values({ userId, currencyId, amount })
		.onConflictDoUpdate({
			target: [characterCoins.userId, characterCoins.currencyId],
			set: { amount }
		})
		.run();
}

/** Sets a character's balance of one coin (GM, or the player for their own purse). */
export function setCoin(
	campaignId: string,
	userId: string,
	currencyId: string,
	amount: number
): Result {
	if (!findCurrency(campaignId, currencyId)) return { ok: false, error: 'currency_missing' };
	writeCoin(getDb(), userId, currencyId, amount);
	emit({ type: 'character.updated', campaignId, userId });
	return { ok: true };
}
