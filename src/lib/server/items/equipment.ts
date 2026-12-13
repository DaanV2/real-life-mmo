// The "worn or wielded" label on a character's stacks.
import { and, eq } from 'drizzle-orm';
import { getDb } from '../db';
import { inventoryEntries } from '../db/schema';
import { emit } from '../events';
import { listInventory } from './inventory';
import type { Result } from './shared';

export interface EquippedItem {
	itemId: string;
	name: string;
	icon: string | null;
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
