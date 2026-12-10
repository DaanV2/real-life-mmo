// Pure trade rules. The server runs `settleTrade` inside one write transaction on freshly read
// holdings, so a trade can never hand out something a character no longer has.

export interface Holdings {
	/** item id -> quantity owned. */
	items: Record<string, number>;
	gold: number;
}

export interface Offer {
	items: Record<string, number>;
	gold: number;
}

export type SettleError = 'not_enough' | 'trade_empty';

export type Settlement = { ok: true; a: Holdings; b: Holdings } | { ok: false; error: SettleError };

/** Whether an offer puts nothing on the table. */
export function isEmptyOffer(offer: Offer): boolean {
	return offer.gold === 0 && Object.values(offer.items).every((q) => q <= 0);
}

/** Whether `holdings` can pay for `offer`. */
export function covers(holdings: Holdings, offer: Offer): boolean {
	if (offer.gold > holdings.gold) return false;
	return Object.entries(offer.items).every(([id, qty]) => (holdings.items[id] ?? 0) >= qty);
}

function move(from: Holdings, to: Holdings, offer: Offer): { from: Holdings; to: Holdings } {
	const fromItems = { ...from.items };
	const toItems = { ...to.items };
	for (const [id, qty] of Object.entries(offer.items)) {
		if (qty <= 0) continue;
		fromItems[id] = (fromItems[id] ?? 0) - qty;
		toItems[id] = (toItems[id] ?? 0) + qty;
	}
	return {
		from: { items: fromItems, gold: from.gold - offer.gold },
		to: { items: toItems, gold: to.gold + offer.gold }
	};
}

function prune(holdings: Holdings): Holdings {
	return {
		gold: holdings.gold,
		items: Object.fromEntries(Object.entries(holdings.items).filter(([, qty]) => qty > 0))
	};
}

/**
 * Swaps the two offers. Fails (changing nothing) when either side no longer owns what it
 * offered, or when both offers are empty. Returned holdings have zero-quantity items removed.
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
