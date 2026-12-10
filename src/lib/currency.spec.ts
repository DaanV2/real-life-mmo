import { describe, expect, it } from 'vitest';
import {
	CURRENCY_PRESETS,
	formatCoins,
	isEmptyCoins,
	parseAmount,
	parseCurrency,
	pruneCoins,
	sortCoins,
	totalValue,
	type CoinType
} from './currency';

const types: CoinType[] = [
	{ id: 'cp', name: 'Copper', abbreviation: 'cp', value: 1 },
	{ id: 'gp', name: 'Gold', abbreviation: 'gp', value: 100 },
	{ id: 'bag', name: 'Bag', abbreviation: '', value: 10 }
];

describe('parseCurrency', () => {
	it('trims and defaults the worth to 1', () => {
		expect(parseCurrency('  Silver  piece ', ' sp ', '')).toEqual({
			ok: true,
			value: { name: 'Silver piece', abbreviation: 'sp', value: 1 }
		});
	});

	it('rejects empty names, long labels and bad worth', () => {
		expect(parseCurrency('', '', '1')).toEqual({ ok: false, error: 'currency_name' });
		expect(parseCurrency('x', 'toolong!', '1')).toEqual({ ok: false, error: 'currency_name' });
		expect(parseCurrency('x', '', '0')).toEqual({ ok: false, error: 'currency_value' });
		expect(parseCurrency('x', '', '1.5')).toEqual({ ok: false, error: 'currency_value' });
	});
});

describe('parseAmount', () => {
	it('accepts 0 to 1,000,000', () => {
		expect(parseAmount('0')).toEqual({ ok: true, value: 0 });
		expect(parseAmount('1000000')).toEqual({ ok: true, value: 1_000_000 });
		expect(parseAmount('1000001')).toEqual({ ok: false, error: 'coin_amount' });
		expect(parseAmount('-1')).toEqual({ ok: false, error: 'coin_amount' });
	});
});

describe('coin helpers', () => {
	it('sorts most valuable first', () => {
		expect(sortCoins(types).map((c) => c.id)).toEqual(['gp', 'bag', 'cp']);
	});

	it('formats non-zero coins and totals their worth', () => {
		const coins = { cp: 5, gp: 2, bag: 0 };
		expect(formatCoins(coins, types)).toBe('2 gp, 5 cp');
		expect(formatCoins({ bag: 3 }, types)).toBe('3 Bag');
		expect(formatCoins({}, types)).toBe('');
		expect(totalValue(coins, types)).toBe(205);
	});

	it('prunes empty coins', () => {
		expect(pruneCoins({ a: 0, b: 2, c: -1 })).toEqual({ b: 2 });
		expect(isEmptyCoins({ a: 0 })).toBe(true);
		expect(isEmptyCoins({ a: 1 })).toBe(false);
	});

	it('ships presets with unique coin names', () => {
		for (const preset of CURRENCY_PRESETS) {
			expect(new Set(preset.coins.map((c) => c.name)).size).toBe(preset.coins.length);
		}
	});
});
