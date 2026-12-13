// Character stacks: what someone carries, and the ways quantities change.
import { and, asc, eq } from 'drizzle-orm';
import { QUANTITY_MAX, canPlayerEditItem } from '#lib/domain/inventory/inventory.ts';
import { getDb } from '../db';
import { inventoryEntries, items } from '../db/schema';
import { emit } from '../events';
import { holdersOf, iconUrl, immediate, type Result } from './shared';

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
