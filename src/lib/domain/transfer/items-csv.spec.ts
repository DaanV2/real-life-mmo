import { describe, expect, it } from 'vitest';
import { itemsToCsv, parseItemsCsv } from './items-csv';

describe('item CSV', () => {
	it('reads back what it wrote, quotes, line breaks and formulas included', () => {
		const items = [
			{ name: 'Rope, 50 ft', description: 'Says "hemp"\nand more' },
			{ name: '=HYPERLINK("x")', description: '-1 to stealth' },
			{ name: 'Lamp', description: '' }
		];
		const csv = itemsToCsv(items);
		expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
		expect(parseItemsCsv(csv)).toEqual({ ok: true, value: items });
	});

	it('accepts semicolons, any column order and extra columns', () => {
		expect(parseItemsCsv('Description;price;Name\r\nSharp;3;Knife\r\n\r\n')).toEqual({
			ok: true,
			value: [{ name: 'Knife', description: 'Sharp' }]
		});
		expect(parseItemsCsv('name\nTorch')).toEqual({
			ok: true,
			value: [{ name: 'Torch', description: '' }]
		});
	});

	it('refuses a missing name column, empty names and duplicates', () => {
		expect(parseItemsCsv('title\nTorch')).toMatchObject({ error: { code: 'header' } });
		expect(parseItemsCsv('name,description\n,x')).toMatchObject({ error: { row: 2 } });
		expect(parseItemsCsv('name\nTorch\nTorch')).toMatchObject({ error: { row: 3 } });
	});
});
