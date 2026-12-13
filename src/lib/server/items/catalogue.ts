// The campaign's item library: listing, creating, editing and deleting items.
import { and, asc, eq } from 'drizzle-orm';
import {
	canPlayerEditItem,
	type InventoryError,
	type ItemInput
} from '#lib/domain/inventory/inventory.ts';
import { getDb } from '../db';
import { items, type Item } from '../db/schema';
import { emit } from '../events';
import { emitForOwners, unlockTradesWith, holdersOf, immediate, type Result } from './shared';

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
	let traders: string[] = [];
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
		const changed =
			existing.name !== input.name ||
			existing.description !== input.description ||
			(input.icon !== undefined && existing.icon !== input.icon);
		if (changed) traders = unlockTradesWith(tx, itemId);
		return { ok: true };
	}, immediate);
	if (result.ok) emitForOwners(campaignId, itemId, traders);
	return result;
}

/** Clears a deleted icon file from every item that used it, and refreshes those who hold one. */
export function clearItemIcon(campaignId: string, icon: string): void {
	const affected = getDb().select({ id: items.id }).from(items).where(eq(items.icon, icon)).all();
	getDb().update(items).set({ icon: null }).where(eq(items.icon, icon)).run();
	for (const { id } of affected) {
		emitForOwners(campaignId, id, unlockTradesWith(getDb(), id));
	}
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
		const traders = unlockTradesWith(tx, itemId);
		tx.delete(items).where(eq(items.id, itemId)).run();
		return { result: { ok: true }, affected: [...new Set([...affected, ...traders])] };
	}, immediate);
	for (const userId of outcome.affected) {
		emit({ type: 'character.updated', campaignId, userId });
		emit({ type: 'trade.updated', campaignId, userId });
	}
	return outcome.result;
}

/** Whether a player may edit or delete this item (they made it and nobody else holds it). */
export function canEditItem(item: Item, userId: string): boolean {
	return canPlayerEditItem(item, userId, holdersOf(getDb(), item.id));
}
