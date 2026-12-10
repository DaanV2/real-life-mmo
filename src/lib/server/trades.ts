import { and, desc, eq, or } from 'drizzle-orm';
import type { InventoryError } from '#lib/inventory.ts';
import {
	canAccept,
	isFullyAccepted,
	settleTrade,
	type Holdings,
	type Offer,
	type TradeSide
} from '#lib/trade.ts';
import { findEditableCharacter, listCampaignCharacters } from './characters';
import { getDb, type DbExecutor } from './db';
import {
	characters,
	inventoryEntries,
	items,
	tradeOffers,
	trades,
	users,
	type Trade
} from './db/schema';
import { emit } from './events';
import { uploadUrl } from './uploads';

// Every mutation below runs in one IMMEDIATE transaction: it takes SQLite's write lock before
// reading, so the holdings it checks cannot change before it writes (no double spend, even with
// two trades open or a GM taking an item at the same moment). Failures are returned, not thrown.

type Result = { ok: true } | { ok: false; error: InventoryError };
const fail = (error: InventoryError): Result => ({ ok: false, error });
const immediate = { behavior: 'immediate' } as const;

function sideOf(trade: Trade, userId: string): TradeSide {
	return trade.initiatorId === userId ? 'initiator' : 'partner';
}

function openTradeFor(db: DbExecutor, userId: string): Trade | undefined {
	return db
		.select()
		.from(trades)
		.where(
			and(
				eq(trades.status, 'open'),
				or(eq(trades.initiatorId, userId), eq(trades.partnerId, userId))
			)
		)
		.get();
}

function clearAgreement(db: DbExecutor, tradeId: string): void {
	db.update(trades)
		.set({
			initiatorLocked: false,
			partnerLocked: false,
			initiatorAccepted: false,
			partnerAccepted: false,
			updatedAt: new Date()
		})
		.where(eq(trades.id, tradeId))
		.run();
}

function readHoldings(db: DbExecutor, userId: string): Holdings {
	const rows = db.select().from(inventoryEntries).where(eq(inventoryEntries.userId, userId)).all();
	const gold =
		db.select({ gold: characters.gold }).from(characters).where(eq(characters.userId, userId)).get()
			?.gold ?? 0;
	return { items: Object.fromEntries(rows.map((row) => [row.itemId, row.quantity])), gold };
}

function readOffer(db: DbExecutor, trade: Trade, userId: string): Offer {
	const rows = db
		.select()
		.from(tradeOffers)
		.where(and(eq(tradeOffers.tradeId, trade.id), eq(tradeOffers.userId, userId)))
		.all();
	const gold = sideOf(trade, userId) === 'initiator' ? trade.initiatorGold : trade.partnerGold;
	return { items: Object.fromEntries(rows.map((row) => [row.itemId, row.quantity])), gold };
}

function writeHoldings(db: DbExecutor, userId: string, before: Holdings, after: Holdings): void {
	for (const itemId of new Set([...Object.keys(before.items), ...Object.keys(after.items)])) {
		const was = before.items[itemId] ?? 0;
		const now = after.items[itemId] ?? 0;
		if (was === now) continue;
		const where = and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId));
		if (now <= 0) db.delete(inventoryEntries).where(where).run();
		else if (was === 0) db.insert(inventoryEntries).values({ userId, itemId, quantity: now }).run();
		else db.update(inventoryEntries).set({ quantity: now }).where(where).run();
	}
	if (before.gold !== after.gold) {
		db.update(characters).set({ gold: after.gold }).where(eq(characters.userId, userId)).run();
	}
}

/** Pushes live updates to both traders (and their inventories when goods moved). */
function announce(trade: Trade, moved = false): void {
	for (const userId of [trade.initiatorId, trade.partnerId]) {
		emit({ type: 'trade.updated', campaignId: trade.campaignId, userId });
		if (moved) emit({ type: 'character.updated', campaignId: trade.campaignId, userId });
	}
}

/** Opens a trade with another finished character; each player can be in only one at a time. */
export function startTrade(campaignId: string, userId: string, partnerId: string): Result {
	if (userId === partnerId || !findEditableCharacter(campaignId, partnerId)) {
		return fail('trade_partner');
	}
	const trade = getDb().transaction((tx) => {
		if (openTradeFor(tx, userId) || openTradeFor(tx, partnerId)) return null;
		return tx
			.insert(trades)
			.values({ campaignId, initiatorId: userId, partnerId })
			.returning()
			.get();
	}, immediate);
	if (!trade) return fail('trade_busy');
	announce(trade);
	return { ok: true };
}

/** Sets how many of an item you offer (0 takes it off the table). Clears all locks. */
export function setItemOffer(userId: string, itemId: string, quantity: number): Result {
	const outcome = getDb().transaction((tx): { result: Result; trade?: Trade } => {
		const trade = openTradeFor(tx, userId);
		if (!trade) return { result: fail('trade_missing') };
		if (quantity > 0) {
			const owned = tx
				.select()
				.from(inventoryEntries)
				.where(and(eq(inventoryEntries.userId, userId), eq(inventoryEntries.itemId, itemId)))
				.get();
			if (!owned || owned.quantity < quantity) return { result: fail('not_enough') };
		}
		const where = and(
			eq(tradeOffers.tradeId, trade.id),
			eq(tradeOffers.userId, userId),
			eq(tradeOffers.itemId, itemId)
		);
		if (quantity === 0) {
			tx.delete(tradeOffers).where(where).run();
		} else {
			tx.insert(tradeOffers)
				.values({ tradeId: trade.id, userId, itemId, quantity })
				.onConflictDoUpdate({
					target: [tradeOffers.tradeId, tradeOffers.userId, tradeOffers.itemId],
					set: { quantity }
				})
				.run();
		}
		clearAgreement(tx, trade.id);
		return { result: { ok: true }, trade };
	}, immediate);
	if (outcome.trade) announce(outcome.trade);
	return outcome.result;
}

/** Sets the gold you offer. Clears all locks. */
export function setGoldOffer(userId: string, gold: number): Result {
	const outcome = getDb().transaction((tx): { result: Result; trade?: Trade } => {
		const trade = openTradeFor(tx, userId);
		if (!trade) return { result: fail('trade_missing') };
		if (gold > readHoldings(tx, userId).gold) return { result: fail('not_enough') };
		const column = sideOf(trade, userId) === 'initiator' ? 'initiatorGold' : 'partnerGold';
		tx.update(trades)
			.set({ [column]: gold })
			.where(eq(trades.id, trade.id))
			.run();
		clearAgreement(tx, trade.id);
		return { result: { ok: true }, trade };
	}, immediate);
	if (outcome.trade) announce(outcome.trade);
	return outcome.result;
}

/** Locks your offer (so the other side can see it is final) or unlocks it, clearing accepts. */
export function setLocked(userId: string, locked: boolean): Result {
	const outcome = getDb().transaction((tx): { result: Result; trade?: Trade } => {
		const trade = openTradeFor(tx, userId);
		if (!trade) return { result: fail('trade_missing') };
		const side = sideOf(trade, userId);
		tx.update(trades)
			.set(
				locked
					? { [`${side}Locked`]: true, updatedAt: new Date() }
					: {
							[`${side}Locked`]: false,
							initiatorAccepted: false,
							partnerAccepted: false,
							updatedAt: new Date()
						}
			)
			.where(eq(trades.id, trade.id))
			.run();
		return { result: { ok: true }, trade };
	}, immediate);
	if (outcome.trade) announce(outcome.trade);
	return outcome.result;
}

/**
 * Accepts the deal. Needs both offers locked. When the other side has accepted too, the swap is
 * applied right here, in the same transaction that re-reads both holdings; if either side no
 * longer has what it offered, nothing moves and the agreement is cleared.
 */
export function acceptTrade(userId: string): Result {
	const outcome = getDb().transaction((tx): { result: Result; trade?: Trade; moved?: boolean } => {
		let trade = openTradeFor(tx, userId);
		if (!trade) return { result: fail('trade_missing') };
		if (!canAccept(trade)) return { result: fail('trade_not_locked') };
		const side = sideOf(trade, userId);
		trade = tx
			.update(trades)
			.set({ [`${side}Accepted`]: true, updatedAt: new Date() })
			.where(eq(trades.id, trade.id))
			.returning()
			.get();
		if (!isFullyAccepted(trade)) return { result: { ok: true }, trade };

		const { initiatorId, partnerId } = trade;
		const a = readHoldings(tx, initiatorId);
		const b = readHoldings(tx, partnerId);
		const settled = settleTrade(
			a,
			b,
			readOffer(tx, trade, initiatorId),
			readOffer(tx, trade, partnerId)
		);
		if (!settled.ok) {
			clearAgreement(tx, trade.id);
			return {
				result: fail(settled.error === 'trade_empty' ? 'trade_empty' : 'trade_failed'),
				trade
			};
		}
		writeHoldings(tx, initiatorId, a, settled.a);
		writeHoldings(tx, partnerId, b, settled.b);
		trade = tx
			.update(trades)
			.set({ status: 'completed', updatedAt: new Date() })
			.where(eq(trades.id, trade.id))
			.returning()
			.get();
		return { result: { ok: true }, trade, moved: true };
	}, immediate);
	if (outcome.trade) announce(outcome.trade, outcome.moved);
	return outcome.result;
}

/** Either trader can walk away; nothing moves. */
export function cancelTrade(userId: string): Result {
	const trade = getDb().transaction((tx) => {
		const open = openTradeFor(tx, userId);
		return open
			? tx
					.update(trades)
					.set({ status: 'cancelled', updatedAt: new Date() })
					.where(eq(trades.id, open.id))
					.returning()
					.get()
			: undefined;
	}, immediate);
	if (!trade) return fail('trade_missing');
	announce(trade);
	return { ok: true };
}

// --- Reading ---------------------------------------------------------------------------------

export interface TradeSideView {
	items: Array<{ itemId: string; name: string; icon: string | null; quantity: number }>;
	gold: number;
	locked: boolean;
	accepted: boolean;
}

export interface TradeView {
	partner: { id: string; name: string };
	mine: TradeSideView;
	theirs: TradeSideView;
	/** Both offers are locked, so the viewer may accept. */
	canAccept: boolean;
}

function sideView(trade: Trade, userId: string): TradeSideView {
	const side = sideOf(trade, userId);
	const offered = getDb()
		.select({
			itemId: items.id,
			name: items.name,
			icon: items.icon,
			quantity: tradeOffers.quantity
		})
		.from(tradeOffers)
		.innerJoin(items, eq(items.id, tradeOffers.itemId))
		.where(and(eq(tradeOffers.tradeId, trade.id), eq(tradeOffers.userId, userId)))
		.orderBy(items.name)
		.all();
	return {
		items: offered.map((row) => ({
			...row,
			icon: row.icon ? uploadUrl('item-icons', row.icon) : null
		})),
		gold: side === 'initiator' ? trade.initiatorGold : trade.partnerGold,
		locked: side === 'initiator' ? trade.initiatorLocked : trade.partnerLocked,
		accepted: side === 'initiator' ? trade.initiatorAccepted : trade.partnerAccepted
	};
}

function nameOf(userId: string): string {
	return (
		getDb().select({ name: users.displayName }).from(users).where(eq(users.id, userId)).get()
			?.name ?? ''
	);
}

/** The viewer's open trade, or null. */
export function getTradeView(userId: string): TradeView | null {
	const trade = openTradeFor(getDb(), userId);
	if (!trade) return null;
	const partnerId = trade.initiatorId === userId ? trade.partnerId : trade.initiatorId;
	return {
		partner: { id: partnerId, name: nameOf(partnerId) },
		mine: sideView(trade, userId),
		theirs: sideView(trade, partnerId),
		canAccept: canAccept(trade)
	};
}

export interface TradeMonitorRow {
	id: string;
	/** Seconds since the epoch of the last change. */
	updatedAt: number;
	initiator: { id: string; name: string } & TradeSideView;
	partner: { id: string; name: string } & TradeSideView;
}

/** Every open trade of a campaign, newest activity first, for the read-only GM monitor. */
export function listOpenTrades(campaignId: string): TradeMonitorRow[] {
	return getDb()
		.select()
		.from(trades)
		.where(and(eq(trades.campaignId, campaignId), eq(trades.status, 'open')))
		.orderBy(desc(trades.updatedAt))
		.all()
		.map((trade) => ({
			id: trade.id,
			updatedAt: Math.floor(trade.updatedAt.getTime() / 1000),
			initiator: {
				id: trade.initiatorId,
				name: nameOf(trade.initiatorId),
				...sideView(trade, trade.initiatorId)
			},
			partner: {
				id: trade.partnerId,
				name: nameOf(trade.partnerId),
				...sideView(trade, trade.partnerId)
			}
		}));
}

const RECENT_SECONDS = 10 * 60;

/** How the viewer's latest finished trade ended, while it is still news. */
export function getRecentTrade(
	userId: string
): { status: 'completed' | 'cancelled'; partnerName: string } | null {
	const trade = getDb()
		.select()
		.from(trades)
		.where(
			and(
				or(eq(trades.initiatorId, userId), eq(trades.partnerId, userId)),
				or(eq(trades.status, 'completed'), eq(trades.status, 'cancelled'))
			)
		)
		.orderBy(desc(trades.updatedAt))
		.limit(1)
		.get();
	if (!trade || trade.status === 'open') return null;
	if (Date.now() / 1000 - trade.updatedAt.getTime() / 1000 > RECENT_SECONDS) return null;
	const partnerId = trade.initiatorId === userId ? trade.partnerId : trade.initiatorId;
	return { status: trade.status, partnerName: nameOf(partnerId) };
}

/** Other finished characters in the campaign the viewer can trade with. */
export function listTradePartners(
	campaignId: string,
	userId: string
): Array<{ id: string; name: string }> {
	return listCampaignCharacters(campaignId)
		.filter((c) => c.completed && c.userId !== userId)
		.map((c) => ({ id: c.userId, name: c.name }));
}
