// Pure currency helpers: coin form parsing, presets and totals. Unit tested in currency.spec.ts.
// A campaign's currency system is a list of coin types; balances and trade offers are plain
// `currency id -> amount` records, and nothing here converts between coins.

import { parseWholeNumber, type InventoryError, type Parsed } from '../inventory/inventory';

export const COIN_NAME_MAX = 30;
export const COIN_ABBREVIATION_MAX = 6;
export const COIN_VALUE_MAX = 1_000_000;
export const COIN_AMOUNT_MAX = 1_000_000;

/** currency id -> amount. Missing ids mean 0. */
export type Coins = Record<string, number>;

export interface CoinType {
	id: string;
	name: string;
	abbreviation: string;
	value: number;
}

export interface CurrencyInput {
	name: string;
	abbreviation: string;
	value: number;
}

export function parseAmount(raw: string): Parsed<number> {
	const value = parseWholeNumber(raw, 0, COIN_AMOUNT_MAX);
	return value === null ? { ok: false, error: 'coin_amount' } : { ok: true, value };
}

/** A coin type: name 1-30 characters, abbreviation up to 6, value 1 or more (smallest unit = 1). */
export function parseCurrency(
	rawName: string,
	rawAbbreviation: string,
	rawValue: string
): Parsed<CurrencyInput> {
	const name = rawName.trim().replace(/\s+/g, ' ');
	if (name.length === 0 || name.length > COIN_NAME_MAX) {
		return { ok: false, error: 'currency_name' satisfies InventoryError };
	}
	const abbreviation = rawAbbreviation.trim();
	if (abbreviation.length > COIN_ABBREVIATION_MAX) return { ok: false, error: 'currency_name' };
	const value = parseWholeNumber(rawValue.trim() === '' ? '1' : rawValue, 1, COIN_VALUE_MAX);
	if (value === null) return { ok: false, error: 'currency_value' };
	return { ok: true, value: { name, abbreviation, value } };
}

export interface CurrencyPreset {
	key: string;
	coins: CurrencyInput[];
}

/** Starting points the GM can load in /admin/currencies; they can be edited afterwards. */
export const CURRENCY_PRESETS: CurrencyPreset[] = [
	{ key: 'gold', coins: [{ name: 'Gold', abbreviation: 'gp', value: 1 }] },
	{
		key: 'dnd',
		coins: [
			{ name: 'Copper', abbreviation: 'cp', value: 1 },
			{ name: 'Silver', abbreviation: 'sp', value: 10 },
			{ name: 'Electrum', abbreviation: 'ep', value: 50 },
			{ name: 'Gold', abbreviation: 'gp', value: 100 },
			{ name: 'Platinum', abbreviation: 'pp', value: 1000 }
		]
	},
	{
		key: 'daggerheart',
		coins: [
			{ name: 'Handful', abbreviation: '', value: 1 },
			{ name: 'Bag', abbreviation: '', value: 10 },
			{ name: 'Chest', abbreviation: '', value: 100 }
		]
	}
];

/** The coin a new campaign starts with. */
export const DEFAULT_COINS: CurrencyInput[] = CURRENCY_PRESETS[0].coins;

/** Coin types from most to least valuable, ties by name. */
export function sortCoins<T extends { name: string; value: number }>(coins: readonly T[]): T[] {
	return [...coins].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

/** Sum of every coin in the smallest unit; for display only. */
export function totalValue(coins: Coins, types: readonly CoinType[]): number {
	return types.reduce((sum, type) => sum + (coins[type.id] ?? 0) * type.value, 0);
}

/** `12 gp`, or `12 Gold` when the coin has no abbreviation. */
export function formatCoin(amount: number, type: Pick<CoinType, 'name' | 'abbreviation'>): string {
	return `${amount} ${type.abbreviation || type.name}`;
}

/** Non-zero coins as `3 gp, 5 sp`, most valuable first; empty when there are none. */
export function formatCoins(coins: Coins, types: readonly CoinType[]): string {
	return sortCoins(types)
		.filter((type) => (coins[type.id] ?? 0) > 0)
		.map((type) => formatCoin(coins[type.id], type))
		.join(', ');
}

/** Drops zero and negative amounts. */
export function pruneCoins(coins: Coins): Coins {
	return Object.fromEntries(Object.entries(coins).filter(([, amount]) => amount > 0));
}

/** Whether the coins on offer are all zero. */
export function isEmptyCoins(coins: Coins): boolean {
	return Object.values(coins).every((amount) => amount <= 0);
}
