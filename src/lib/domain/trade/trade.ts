import { isEmptyCoins, pruneCoins, type Coins } from '../currency/currency';

// Pure trade rules. The server runs `settleTrade` inside one write transaction on freshly read
// holdings, so a trade can never hand out something a character no longer has.

export interface Holdings {
	/** item id -> quantity owned. */
	items: Record<string, number>;
	/** currency id -> amount. */
	coins: Coins;
}

export interface Offer {
	items: Record<string, number>;
	/** currency id -> amount. */
	coins: Coins;
}

export type SettleError = 'not_enough' | 'trade_empty';

export type Settlement = { ok: true; a: Holdings; b: Holdings } | { ok: false; error: SettleError };

/** Whether an offer puts nothing on the table. */
export function isEmptyOffer(offer: Offer): boolean {
	return isEmptyCoins(offer.coins) && Object.values(offer.items).every((q) => q <= 0);
}

/** Whether `holdings` can pay for `offer`. */
export function covers(holdings: Holdings, offer: Offer): boolean {
	if (!Object.entries(offer.coins).every(([id, amount]) => (holdings.coins[id] ?? 0) >= amount)) {
		return false;
	}
	return Object.entries(offer.items).every(([id, qty]) => (holdings.items[id] ?? 0) >= qty);
}

function move(from: Holdings, to: Holdings, offer: Offer): { from: Holdings; to: Holdings } {
	const fromItems = { ...from.items };
	const toItems = { ...to.items };
	const fromCoins = { ...from.coins };
	const toCoins = { ...to.coins };
	for (const [id, amount] of Object.entries(offer.coins)) {
		if (amount <= 0) continue;
		fromCoins[id] = (fromCoins[id] ?? 0) - amount;
		toCoins[id] = (toCoins[id] ?? 0) + amount;
	}
	for (const [id, qty] of Object.entries(offer.items)) {
		if (qty <= 0) continue;
		fromItems[id] = (fromItems[id] ?? 0) - qty;
		toItems[id] = (toItems[id] ?? 0) + qty;
	}
	return {
		from: { items: fromItems, coins: fromCoins },
		to: { items: toItems, coins: toCoins }
	};
}

function prune(holdings: Holdings): Holdings {
	return {
		coins: pruneCoins(holdings.coins),
		items: Object.fromEntries(Object.entries(holdings.items).filter(([, qty]) => qty > 0))
	};
}

/**
 * Swaps the two offers. Fails (changing nothing) when either side no longer owns what it
 * offered, or when both offers are empty. Returned holdings have zero-quantity items and empty coins removed.
 */
export function settleTrade(a: Holdings, b: Holdings, offerA: Offer, offerB: Offer): Settlement {
	if (isEmptyOffer(offerA) && isEmptyOffer(offerB)) return { ok: false, error: 'trade_empty' };
	if (!covers(a, offerA) || !covers(b, offerB)) return { ok: false, error: 'not_enough' };
	const first = move(a, b, offerA);
	const second = move(first.to, first.from, offerB);
	return { ok: true, a: prune(second.to), b: prune(second.from) };
}

export type TradeSide = 'initiator' | 'partner';

export interface TradeFlags {
	initiatorLocked: boolean;
	partnerLocked: boolean;
	initiatorAccepted: boolean;
	partnerAccepted: boolean;
}

/** Both players have locked their offers, so either may accept. */
export function canAccept(flags: TradeFlags): boolean {
	return flags.initiatorLocked && flags.partnerLocked;
}

/** Both players accepted: time to swap. */
export function isFullyAccepted(flags: TradeFlags): boolean {
	return canAccept(flags) && flags.initiatorAccepted && flags.partnerAccepted;
}
