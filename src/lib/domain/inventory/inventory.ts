// Pure inventory helpers: form parsing and error codes shared by the item, inventory and trade
// pages. Unit tested in inventory.spec.ts.

import type { Result } from '#lib/result.ts';

export const ITEM_NAME_MAX = 60;
export const ITEM_DESCRIPTION_MAX = 500;
export const QUANTITY_MAX = 9999;

export type InventoryError =
	| 'item_name'
	| 'item_description'
	| 'item_icon'
	| 'item_exists'
	| 'item_missing'
	| 'quantity'
	| 'coin_amount'
	| 'currency_name'
	| 'currency_value'
	| 'currency_exists'
	| 'currency_missing'
	| 'item_locked'
	| 'not_enough'
	| 'character_missing'
	| 'trade_missing'
	| 'trade_partner'
	| 'trade_busy'
	| 'trade_not_locked'
	| 'trade_empty'
	| 'trade_failed';

export type Parsed<T> = Result<T, InventoryError>;

/** A whole number from `min` to `max` (inclusive) typed in a form field. */
export function parseWholeNumber(raw: string, min: number, max: number): number | null {
	const text = raw.trim();
	if (!/^\d{1,9}$/.test(text)) return null;
	const value = Number(text);
	return value >= min && value <= max ? value : null;
}

export function parseQuantity(raw: string, min = 1): Parsed<number> {
	const value = parseWholeNumber(raw, min, QUANTITY_MAX);
	return value === null ? { ok: false, error: 'quantity' } : { ok: true, value };
}

export interface ItemInput {
	name: string;
	description: string;
	/** Uploaded icon file name (category item-icons); null clears it, undefined leaves it alone. */
	icon?: string | null;
}

/**
 * The icon picked in the item form: empty means none, anything else must be one of the files
 * the GM has uploaded to the item-icons category (`available` holds their names).
 */
export function parseItemIcon(raw: string, available: readonly string[]): Parsed<string | null> {
	const name = raw.trim();
	if (name === '') return { ok: true, value: null };
	return available.includes(name) ? { ok: true, value: name } : { ok: false, error: 'item_icon' };
}

/** Item library entry: name 1-60 characters, optional description up to 500. */
export function parseItem(rawName: string, rawDescription: string): Parsed<ItemInput> {
	const name = rawName.trim().replace(/\s+/g, ' ');
	if (name.length === 0 || name.length > ITEM_NAME_MAX) return { ok: false, error: 'item_name' };
	const description = rawDescription.trim();
	if (description.length > ITEM_DESCRIPTION_MAX) return { ok: false, error: 'item_description' };
	return { ok: true, value: { name, description } };
}

/**
 * Whether a player may rename or delete a library item: they made it, and nobody else holds or
 * offers it. The GM may always edit. `holders` are the user ids with a stack or a trade offer.
 */
export function canPlayerEditItem(
	item: { createdBy: string | null },
	userId: string,
	holders: readonly string[]
): boolean {
	return item.createdBy === userId && holders.every((holder) => holder === userId);
}
