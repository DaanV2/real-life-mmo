import { and, asc, count, eq, inArray } from 'drizzle-orm';
import {
	QUANTITY_MAX,
	canPlayerEditItem,
	type InventoryError,
	type ItemInput
} from '#lib/inventory.ts';
import { getDb, type DbExecutor } from './db';
import { inventoryEntries, items, tradeOffers, trades, users, type Item } from './db/schema';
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
	/** The owner made this item and nobody else holds it, so they may edit or delete it. */
	editable: boolean;
	/** Icon file name (not URL), to preselect in the edit form. */
	iconFile: string | null;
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

export interface ItemRow {
	id: string;
	name: string;
	description: string;
	/** Icon file name, or null. */
	icon: string | null;
	/** How many characters carry it. */
	holders: number;
	/** Display name of the player who made it, or null for GM items. */
	madeBy: string | null;
}

/** The library with how many characters hold each item and who made it, for the GM table. */
export function listItemRows(campaignId: string): ItemRow[] {
	const db = getDb();
	const holders = new Map(
		db
			.select({ itemId: inventoryEntries.itemId, count: count() })
			.from(inventoryEntries)
			.innerJoin(items, eq(items.id, inventoryEntries.itemId))
			.where(eq(items.campaignId, campaignId))
			.groupBy(inventoryEntries.itemId)
			.all()
			.map((row) => [row.itemId, row.count])
	);
	return db
		.select({
			id: items.id,
			name: items.name,
			description: items.description,
			icon: items.icon,
			madeBy: users.displayName
		})
		.from(items)
		.leftJoin(users, eq(users.id, items.createdBy))
		.where(eq(items.campaignId, campaignId))
		.orderBy(asc(items.name))
		.all()
		.map((row) => ({ ...row, holders: holders.get(row.id) ?? 0 }));
}

export function findItem(campaignId: string, itemId: string): Item | undefined {
	return getDb()
		.select()
		.from(items)
		.where(and(eq(items.id, itemId), eq(items.campaignId, campaignId)))
		.get();
}

/**
 * Adds an item to the campaign library. `createdBy` is the player who made it, who may then edit
 * or delete it while nobody else holds it (see canPlayerEditItem); GM items have none.
 */
export function createItem(
	campaignId: string,
	input: ItemInput,
	createdBy: string | null = null
): { ok: true; id: string } | { ok: false; error: InventoryError } {
	const clash = getDb()
		.select({ id: items.id })
		.from(items)
		.where(and(eq(items.campaignId, campaignId), eq(items.name, input.name)))
		.get();
	if (clash) return { ok: false, error: 'item_exists' };
	const { id } = getDb()
		.insert(items)
		.values({
			campaignId,
			name: input.name,
			description: input.description,
			icon: input.icon ?? null,
			createdBy
		})
		.returning({ id: items.id })
		.get();
	return { ok: true, id };
}

/** Everyone holding or offering an item. */
function holdersOf(db: DbExecutor, itemId: string): string[] {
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

const immediate = { behavior: 'immediate' } as const;

/**
 * Edits an item. With `actor` (a player) the edit only goes through for their own item that
 * nobody else holds; the check shares the write transaction so a trade cannot slip in between.
 */
export function updateItem(
	campaignId: string,
	itemId: string,
	input: ItemInput,
	actor?: string
): Result {
	const result = getDb().transaction((tx): Result => {
		const existing = tx
			.select()
			.from(items)
			.where(and(eq(items.id, itemId), eq(items.campaignId, campaignId)))
			.get();
		if (!existing) return { ok: false, error: 'item_missing' };
		if (actor && !canPlayerEditItem(existing, actor, holdersOf(tx, itemId))) {
			return { ok: false, error: 'item_locked' };
		}
		const clash = tx
			.select({ id: items.id })
			.from(items)
			.where(and(eq(items.campaignId, campaignId), eq(items.name, input.name)))
			.get();
		if (clash && clash.id !== itemId) return { ok: false, error: 'item_exists' };
		tx.update(items)
			.set({
				name: input.name,
				description: input.description,
				...(input.icon === undefined ? {} : { icon: input.icon })
			})
			.where(eq(items.id, itemId))
			.run();
		return { ok: true };
	}, immediate);
	if (result.ok) emitForOwners(campaignId, itemId);
	return result;
}

/** Clears a deleted icon file from every item that used it, and refreshes those who hold one. */
export function clearItemIcon(campaignId: string, icon: string): void {
	const affected = getDb().select({ id: items.id }).from(items).where(eq(items.icon, icon)).all();
	getDb().update(items).set({ icon: null }).where(eq(items.icon, icon)).run();
	for (const { id } of affected) emitForOwners(campaignId, id);
}

/**
 * Deletes an item everywhere (inventories and trade offers cascade). Open trades that had it on
 * the table lose their locks so nobody accepts a deal that silently changed. With `actor` (a
 * player) only their own, otherwise unheld item can go.
 */
export function deleteItem(campaignId: string, itemId: string, actor?: string): Result {
	const outcome = getDb().transaction((tx): { result: Result; affected: string[] } => {
		const existing = tx
			.select()
			.from(items)
			.where(and(eq(items.id, itemId), eq(items.campaignId, campaignId)))
			.get();
		if (!existing) return { result: { ok: false, error: 'item_missing' }, affected: [] };
		const affected = holdersOf(tx, itemId);
		if (actor && !canPlayerEditItem(existing, actor, affected)) {
			return { result: { ok: false, error: 'item_locked' }, affected: [] };
		}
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
		return { result: { ok: true }, affected };
	}, immediate);
	for (const userId of outcome.affected) {
		emit({ type: 'character.updated', campaignId, userId });
		emit({ type: 'trade.updated', campaignId, userId });
	}
	return outcome.result;
}

function emitForOwners(campaignId: string, itemId: string): void {
	for (const userId of holdersOf(getDb(), itemId)) {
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
			equipped: inventoryEntries.equipped,
			createdBy: items.createdBy
		})
		.from(inventoryEntries)
		.innerJoin(items, eq(items.id, inventoryEntries.itemId))
		.where(eq(inventoryEntries.userId, userId))
		.orderBy(asc(items.name))
		.all()
		.map(({ createdBy, ...row }) => ({
			...row,
			iconFile: row.icon,
			icon: iconUrl(row.icon),
			editable: canPlayerEditItem({ createdBy }, userId, holdersOf(getDb(), row.itemId))
		}));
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

/**
 * Sets how many of an item a character holds (0 removes the stack). Used by players to manage
 * their own backpack; the GM uses giveItem/takeItem. The item must belong to the campaign.
 */
export function setQuantity(
	campaignId: string,
	userId: string,
	itemId: string,
	quantity: number
): Result {
	if (quantity > QUANTITY_MAX) return { ok: false, error: 'quantity' };
	const result = getDb().transaction((tx): Result => {
		const item = tx
			.select({ id: items.id })
			.from(items)
			.where(and(eq(items.id, itemId), eq(items.campaignId, campaignId)))
			.get();
		if (!item) return { ok: false, error: 'item_missing' };
		const where = and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId));
		if (quantity === 0) {
			tx.delete(inventoryEntries).where(where).run();
		} else {
			tx.insert(inventoryEntries)
				.values({ userId, itemId, quantity })
				.onConflictDoUpdate({
					target: [inventoryEntries.userId, inventoryEntries.itemId],
					set: { quantity }
				})
				.run();
		}
		return { ok: true };
	}, immediate);
	if (result.ok) emit({ type: 'character.updated', campaignId, userId });
	return result;
}

/** Whether a player may edit or delete this item (they made it and nobody else holds it). */
export function canEditItem(item: Item, userId: string): boolean {
	return canPlayerEditItem(item, userId, holdersOf(getDb(), item.id));
}
