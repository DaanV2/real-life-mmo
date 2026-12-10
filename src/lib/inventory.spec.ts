import { describe, expect, it } from 'vitest';
import {
	ITEM_DESCRIPTION_MAX,
	ITEM_NAME_MAX,
	QUANTITY_MAX,
	canPlayerEditItem,
	parseItem,
	parseItemIcon,
	parseQuantity
} from './inventory';

describe('parseItem', () => {
	it('trims and collapses the name', () => {
		expect(parseItem('  Healing   Potion ', ' Restores HP. ')).toEqual({
			ok: true,
			value: { name: 'Healing Potion', description: 'Restores HP.' }
		});
	});

	it('rejects empty and over-long names and descriptions', () => {
		expect(parseItem('   ', '')).toEqual({ ok: false, error: 'item_name' });
		expect(parseItem('x'.repeat(ITEM_NAME_MAX + 1), '')).toEqual({ ok: false, error: 'item_name' });
		expect(parseItem('Rope', 'x'.repeat(ITEM_DESCRIPTION_MAX + 1))).toEqual({
			ok: false,
			error: 'item_description'
		});
	});
});

describe('parseQuantity', () => {
	it('accepts whole numbers in range', () => {
		expect(parseQuantity('3')).toEqual({ ok: true, value: 3 });
		expect(parseQuantity('0', 0)).toEqual({ ok: true, value: 0 });
	});

	it('rejects zero (when min is 1), negatives, decimals, junk and huge numbers', () => {
		for (const raw of ['0', '-1', '1.5', 'abc', '', '1e3', String(QUANTITY_MAX + 1)]) {
			expect(parseQuantity(raw).ok).toBe(false);
		}
	});
});

describe('parseItemIcon', () => {
	const files = ['u-abc.png', 'u-def.webp'];

	it('treats empty as no icon', () => {
		expect(parseItemIcon('', files)).toEqual({ ok: true, value: null });
		expect(parseItemIcon('  ', files)).toEqual({ ok: true, value: null });
	});

	it('accepts only uploaded files', () => {
		expect(parseItemIcon(' u-abc.png ', files)).toEqual({ ok: true, value: 'u-abc.png' });
		expect(parseItemIcon('../etc/passwd', files)).toEqual({ ok: false, error: 'item_icon' });
		expect(parseItemIcon('u-zzz.png', files)).toEqual({ ok: false, error: 'item_icon' });
	});
});

describe('canPlayerEditItem', () => {
	it('needs the creator and no other holder', () => {
		expect(canPlayerEditItem({ createdBy: 'a' }, 'a', [])).toBe(true);
		expect(canPlayerEditItem({ createdBy: 'a' }, 'a', ['a'])).toBe(true);
		expect(canPlayerEditItem({ createdBy: 'a' }, 'a', ['a', 'b'])).toBe(false);
		expect(canPlayerEditItem({ createdBy: 'a' }, 'b', [])).toBe(false);
		expect(canPlayerEditItem({ createdBy: null }, 'a', [])).toBe(false);
	});
});
