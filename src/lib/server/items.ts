import { and, asc, eq, inArray } from 'drizzle-orm';
import { QUANTITY_MAX, type InventoryError, type ItemInput } from '#lib/inventory.ts';
import { getDb } from './db';
import { characters, inventoryEntries, items, tradeOffers, trades, type Item } from './db/schema';
import { emit } from './events';
import { uploadUrl } from './uploads';

type Result = { ok: true } | { ok: false; error: InventoryError };

export interface InventoryRow {
	itemId: string;
	name: string;
	description: string;
	quantity: number;
	/** URL of the item's icon, or null (the first letter is shown instead). */
	icon: string | null;
	equipped: boolean;
}

export interface EquippedItem {
	itemId: string;
	name: string;
	icon: string | null;
}

const iconUrl = (icon: string | null) => (icon ? uploadUrl('item-icons', icon) : null);

export function listItems(campaignId: string): Item[] {
	return getDb()
		.select()
		.from(items)
		.where(eq(items.campaignId, campaignId))
		.orderBy(asc(items.name))
		.all();
}

export function findItem(campaignId: string, itemId: string): Item | undefined {
	return getDb()
		.select()
		.from(items)
		.where(and(eq(items.id, itemId), eq(items.campaignId, campaignId)))
		.get();
}

export function createItem(campaignId: string, input: ItemInput): Result {
	const clash = getDb()
		.select({ id: items.id })
		.from(items)
		.where(and(eq(items.campaignId, campaignId), eq(items.name, input.name)))
		.get();
	if (clash) return { ok: false, error: 'item_exists' };
	getDb()
		.insert(items)
		.values({
			campaignId,
			name: input.name,
			description: input.description,
			icon: input.icon ?? null
		})
		.run();
	return { ok: true };
}

export function updateItem(campaignId: string, itemId: string, input: ItemInput): Result {
	const existing = findItem(campaignId, itemId);
	if (!existing) return { ok: false, error: 'item_missing' };
	const clash = getDb()
		.select({ id: items.id })
		.from(items)
		.where(and(eq(items.campaignId, campaignId), eq(items.name, input.name)))
		.get();
	if (clash && clash.id !== itemId) return { ok: false, error: 'item_exists' };
	getDb()
		.update(items)
		.set({
			name: input.name,
			description: input.description,
			...(input.icon === undefined ? {} : { icon: input.icon })
		})
		.where(eq(items.id, itemId))
		.run();
	emitForOwners(campaignId, itemId);
	return { ok: true };
}

/** Clears a deleted icon file from every item that used it, and refreshes those who hold one. */
export function clearItemIcon(campaignId: string, icon: string): void {
	const affected = getDb().select({ id: items.id }).from(items).where(eq(items.icon, icon)).all();
	getDb().update(items).set({ icon: null }).where(eq(items.icon, icon)).run();
	for (const { id } of affected) emitForOwners(campaignId, id);
}

/**
 * Deletes an item everywhere (inventories and trade offers cascade). Open trades that had it on
 * the table lose their locks so nobody accepts a deal that silently changed.
 */
export function deleteItem(campaignId: string, itemId: string): Result {
	if (!findItem(campaignId, itemId)) return { ok: false, error: 'item_missing' };
	const affected = emitTargets(itemId);
	getDb().transaction((tx) => {
		const tradeIds = tx
			.select({ id: tradeOffers.tradeId })
			.from(tradeOffers)
			.where(eq(tradeOffers.itemId, itemId))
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
		tx.delete(items).where(eq(items.id, itemId)).run();
	});
	for (const userId of affected) {
		emit({ type: 'character.updated', campaignId, userId });
		emit({ type: 'trade.updated', campaignId, userId });
	}
	return { ok: true };
}

/** Users holding or offering an item, so they get a live refresh when it changes. */
function emitTargets(itemId: string): string[] {
	const db = getDb();
	const owners = db
		.select({ userId: inventoryEntries.userId })
		.from(inventoryEntries)
		.where(eq(inventoryEntries.itemId, itemId))
		.all();
	const offerers = db
		.select({ userId: tradeOffers.userId })
		.from(tradeOffers)
		.where(eq(tradeOffers.itemId, itemId))
		.all();
	return [...new Set([...owners, ...offerers].map((row) => row.userId))];
}

function emitForOwners(campaignId: string, itemId: string): void {
	for (const userId of emitTargets(itemId)) {
		emit({ type: 'character.updated', campaignId, userId });
		emit({ type: 'trade.updated', campaignId, userId });
	}
}

/** A character's stacks with item details, sorted by name. */
export function listInventory(userId: string): InventoryRow[] {
	return getDb()
		.select({
			itemId: items.id,
			name: items.name,
			description: items.description,
			quantity: inventoryEntries.quantity,
			icon: items.icon,
			equipped: inventoryEntries.equipped
		})
		.from(inventoryEntries)
		.innerJoin(items, eq(items.id, inventoryEntries.itemId))
		.where(eq(inventoryEntries.userId, userId))
		.orderBy(asc(items.name))
		.all()
		.map((row) => ({ ...row, icon: iconUrl(row.icon) }));
}

/** The items a character has marked as worn or wielded, for the TV card. */
export function listEquipped(userId: string): EquippedItem[] {
	return listInventory(userId)
		.filter((row) => row.equipped)
		.map(({ itemId, name, icon }) => ({ itemId, name, icon }));
}

/** The owner marks one of their stacks as equipped (or not). Only items they hold can be set. */
export function setEquipped(
	campaignId: string,
	userId: string,
	itemId: string,
	equipped: boolean
): Result {
	const changed = getDb()
		.update(inventoryEntries)
		.set({ equipped })
		.where(and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId)))
		.run().changes;
	if (changed === 0) return { ok: false, error: 'item_missing' };
	emit({ type: 'character.updated', campaignId, userId });
	return { ok: true };
}

export function getGold(userId: string): number {
	return (
		getDb()
			.select({ gold: characters.gold })
			.from(characters)
			.where(eq(characters.userId, userId))
			.get()?.gold ?? 0
	);
}

export function setGold(campaignId: string, userId: string, gold: number): void {
	getDb().update(characters).set({ gold }).where(eq(characters.userId, userId)).run();
	emit({ type: 'character.updated', campaignId, userId });
}

/** GM hands out `quantity` of an item. The caller has verified the character and the item. */
export function giveItem(
	campaignId: string,
	userId: string,
	itemId: string,
	quantity: number
): Result {
	const result = getDb().transaction((tx): Result => {
		const row = tx
			.select()
			.from(inventoryEntries)
			.where(and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId)))
			.get();
		const total = (row?.quantity ?? 0) + quantity;
		if (total > QUANTITY_MAX) return { ok: false, error: 'quantity' };
		if (row) {
			tx.update(inventoryEntries)
				.set({ quantity: total })
				.where(eq(inventoryEntries.id, row.id))
				.run();
		} else {
			tx.insert(inventoryEntries).values({ userId, itemId, quantity }).run();
		}
		return { ok: true };
	});
	if (result.ok) emit({ type: 'character.updated', campaignId, userId });
	return result;
}

/** GM takes `quantity` of an item away; fails when the character has fewer. */
export function takeItem(
	campaignId: string,
	userId: string,
	itemId: string,
	quantity: number
): Result {
	const result = getDb().transaction((tx): Result => {
		const row = tx
			.select()
			.from(inventoryEntries)
			.where(and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId)))
			.get();
		if (!row || row.quantity < quantity) return { ok: false, error: 'not_enough' };
		if (row.quantity === quantity) {
			tx.delete(inventoryEntries).where(eq(inventoryEntries.id, row.id)).run();
		} else {
			tx.update(inventoryEntries)
				.set({ quantity: row.quantity - quantity })
				.where(eq(inventoryEntries.id, row.id))
				.run();
		}
		return { ok: true };
	});
	if (result.ok) emit({ type: 'character.updated', campaignId, userId });
	return result;
}
