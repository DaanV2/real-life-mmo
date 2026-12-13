// Helpers used by more than one items module; not part of the public API.
import { and, eq, inArray } from 'drizzle-orm';
import type { Outcome } from '#lib/result.ts';
import type { InventoryError } from '#lib/domain/inventory/inventory.ts';
import { getDb, type DbExecutor } from '../db';
import { inventoryEntries, tradeOffers, trades } from '../db/schema';
import { emit } from '../events';
import { uploadUrl } from '../uploads';

export type Result = Outcome<InventoryError>;

export const iconUrl = (icon: string | null) => (icon ? uploadUrl('item-icons', icon) : null);

export const immediate = { behavior: 'immediate' } as const;

/**
 * Everyone holding an item, or offering it in an open trade. Offers of completed and cancelled
 * trades stay in the table as history and do not count.
 */
export function holdersOf(db: DbExecutor, itemId: string): string[] {
	const owners = db
		.select({ userId: inventoryEntries.userId })
		.from(inventoryEntries)
		.where(eq(inventoryEntries.itemId, itemId))
		.all();
	const offerers = db
		.select({ userId: tradeOffers.userId })
		.from(tradeOffers)
		.innerJoin(trades, eq(trades.id, tradeOffers.tradeId))
		.where(and(eq(tradeOffers.itemId, itemId), eq(trades.status, 'open')))
		.all();
	return [...new Set([...owners, ...offerers].map((row) => row.userId))];
}

/**
 * Removes locks and accepts from every open trade with this item on the table, so nobody accepts a
 * deal that silently changed. Returns both traders of each, who need to be told.
 */
export function unlockTradesWith(db: DbExecutor, itemId: string): string[] {
	const open = db
		.select({ id: trades.id, initiatorId: trades.initiatorId, partnerId: trades.partnerId })
		.from(trades)
		.innerJoin(tradeOffers, eq(tradeOffers.tradeId, trades.id))
		.where(and(eq(tradeOffers.itemId, itemId), eq(trades.status, 'open')))
		.all();
	if (open.length === 0) return [];
	db.update(trades)
		.set({
			initiatorLocked: false,
			partnerLocked: false,
			initiatorAccepted: false,
			partnerAccepted: false,
			updatedAt: new Date()
		})
		.where(
			inArray(
				trades.id,
				open.map((trade) => trade.id)
			)
		)
		.run();
	return [...new Set(open.flatMap((trade) => [trade.initiatorId, trade.partnerId]))];
}

/** Refreshes the sheets and trades of everyone holding or offering the item. */
export function emitForOwners(campaignId: string, itemId: string, also: string[] = []): void {
	for (const userId of new Set([...holdersOf(getDb(), itemId), ...also])) {
		emit({ type: 'character.updated', campaignId, userId });
		emit({ type: 'trade.updated', campaignId, userId });
	}
}
