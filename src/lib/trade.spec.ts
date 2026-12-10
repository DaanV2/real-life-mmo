import { describe, expect, it } from 'vitest';
import { canAccept, covers, isFullyAccepted, settleTrade, type Holdings } from './trade';

const flags = {
	initiatorLocked: true,
	partnerLocked: true,
	initiatorAccepted: true,
	partnerAccepted: true
};

describe('settleTrade', () => {
	const a: Holdings = { items: { sword: 1, potion: 3 }, gold: 10 };
	const b: Holdings = { items: { shield: 1, potion: 1 }, gold: 5 };

	it('swaps items and gold both ways', () => {
		const result = settleTrade(
			a,
			b,
			{ items: { sword: 1, potion: 2 }, gold: 4 },
			{ items: { shield: 1 }, gold: 0 }
		);
		expect(result).toEqual({
			ok: true,
			a: { items: { potion: 1, shield: 1 }, gold: 6 },
			b: { items: { potion: 3, sword: 1 }, gold: 9 }
		});
	});

	it('does not mutate its inputs', () => {
		settleTrade(a, b, { items: { sword: 1 }, gold: 0 }, { items: {}, gold: 5 });
		expect(a).toEqual({ items: { sword: 1, potion: 3 }, gold: 10 });
		expect(b).toEqual({ items: { shield: 1, potion: 1 }, gold: 5 });
	});

	it('rejects offers a side can no longer pay (double spend)', () => {
		expect(settleTrade(a, b, { items: { sword: 2 }, gold: 0 }, { items: {}, gold: 0 })).toEqual({
			ok: false,
			error: 'not_enough'
		});
		expect(settleTrade(a, b, { items: {}, gold: 11 }, { items: {}, gold: 0 })).toEqual({
			ok: false,
			error: 'not_enough'
		});
		expect(settleTrade(a, b, { items: {}, gold: 0 }, { items: { sword: 1 }, gold: 0 })).toEqual({
			ok: false,
			error: 'not_enough'
		});
	});

	it('rejects a trade where nothing is offered', () => {
		expect(settleTrade(a, b, { items: {}, gold: 0 }, { items: { shield: 0 }, gold: 0 })).toEqual({
			ok: false,
			error: 'trade_empty'
		});
	});

	it('allows a one-sided gift', () => {
		const result = settleTrade(a, b, { items: { sword: 1 }, gold: 0 }, { items: {}, gold: 0 });
		expect(result.ok).toBe(true);
	});

	it('conserves every item and coin', () => {
		const result = settleTrade(
			a,
			b,
			{ items: { potion: 3 }, gold: 10 },
			{ items: { potion: 1, shield: 1 }, gold: 5 }
		);
		if (!result.ok) throw new Error('expected success');
		const total = (h: Holdings, id: string) => h.items[id] ?? 0;
		for (const id of ['sword', 'potion', 'shield']) {
			expect(total(result.a, id) + total(result.b, id)).toBe(total(a, id) + total(b, id));
		}
		expect(result.a.gold + result.b.gold).toBe(a.gold + b.gold);
	});
});

describe('trade flags', () => {
	it('needs both locks before anyone can accept', () => {
		expect(canAccept(flags)).toBe(true);
		expect(canAccept({ ...flags, partnerLocked: false })).toBe(false);
	});

	it('completes only when both accepted', () => {
		expect(isFullyAccepted(flags)).toBe(true);
		expect(isFullyAccepted({ ...flags, partnerAccepted: false })).toBe(false);
		expect(isFullyAccepted({ ...flags, initiatorLocked: false })).toBe(false);
	});
});

describe('covers', () => {
	it('treats missing items as zero', () => {
		expect(covers({ items: {}, gold: 0 }, { items: { x: 1 }, gold: 0 })).toBe(false);
		expect(covers({ items: { x: 1 }, gold: 0 }, { items: { x: 1 }, gold: 0 })).toBe(true);
	});
});
