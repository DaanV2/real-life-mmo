import { describe, expect, it } from 'vitest';
import { canAccept, covers, isFullyAccepted, settleTrade, type Holdings } from './trade';

const flags = {
	initiatorLocked: true,
	partnerLocked: true,
	initiatorAccepted: true,
	partnerAccepted: true
};

describe('settleTrade', () => {
	const a: Holdings = { items: { sword: 1, potion: 3 }, coins: { gp: 10 } };
	const b: Holdings = { items: { shield: 1, potion: 1 }, coins: { gp: 5 } };

	it('swaps items and coins both ways', () => {
		const result = settleTrade(
			a,
			b,
			{ items: { sword: 1, potion: 2 }, coins: { gp: 4 } },
			{ items: { shield: 1 }, coins: {} }
		);
		expect(result).toEqual({
			ok: true,
			a: { items: { potion: 1, shield: 1 }, coins: { gp: 6 } },
			b: { items: { potion: 3, sword: 1 }, coins: { gp: 9 } }
		});
	});

	it('does not mutate its inputs', () => {
		settleTrade(a, b, { items: { sword: 1 }, coins: {} }, { items: {}, coins: { gp: 5 } });
		expect(a).toEqual({ items: { sword: 1, potion: 3 }, coins: { gp: 10 } });
		expect(b).toEqual({ items: { shield: 1, potion: 1 }, coins: { gp: 5 } });
	});

	it('rejects offers a side can no longer pay (double spend)', () => {
		expect(settleTrade(a, b, { items: { sword: 2 }, coins: {} }, { items: {}, coins: {} })).toEqual(
			{
				ok: false,
				error: 'not_enough'
			}
		);
		expect(settleTrade(a, b, { items: {}, coins: { gp: 11 } }, { items: {}, coins: {} })).toEqual({
			ok: false,
			error: 'not_enough'
		});
		expect(settleTrade(a, b, { items: {}, coins: {} }, { items: { sword: 1 }, coins: {} })).toEqual(
			{
				ok: false,
				error: 'not_enough'
			}
		);
	});

	it('rejects a trade where nothing is offered', () => {
		expect(
			settleTrade(a, b, { items: {}, coins: {} }, { items: { shield: 0 }, coins: {} })
		).toEqual({
			ok: false,
			error: 'trade_empty'
		});
	});

	it('allows a one-sided gift', () => {
		const result = settleTrade(a, b, { items: { sword: 1 }, coins: {} }, { items: {}, coins: {} });
		expect(result.ok).toBe(true);
	});

	it('conserves every item and coin', () => {
		const result = settleTrade(
			a,
			b,
			{ items: { potion: 3 }, coins: { gp: 10 } },
			{ items: { potion: 1, shield: 1 }, coins: { gp: 5 } }
		);
		if (!result.ok) throw new Error('expected success');
		const total = (h: Holdings, id: string) => h.items[id] ?? 0;
		for (const id of ['sword', 'potion', 'shield']) {
			expect(total(result.a, id) + total(result.b, id)).toBe(total(a, id) + total(b, id));
		}
		expect(result.a.coins.gp + result.b.coins.gp).toBe(a.coins.gp + b.coins.gp);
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
		expect(covers({ items: {}, coins: {} }, { items: { x: 1 }, coins: {} })).toBe(false);
		expect(covers({ items: { x: 1 }, coins: {} }, { items: { x: 1 }, coins: {} })).toBe(true);
	});
});
