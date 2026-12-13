// The item library as CSV (`name,description`), for editing in a spreadsheet. Pure.

import type { Result } from '#lib/result.ts';
import { parseItem } from '#lib/domain/inventory/inventory.ts';

export interface CsvItem {
	name: string;
	description: string;
}

export interface CsvError {
	code: 'header' | 'row';
	/** 1-based record number (the header is 1), so it matches the spreadsheet's row. */
	row: number;
}

// Spreadsheets run cells starting with these as formulas, and players can name items. Export puts
// an apostrophe in front; import takes it off again.
const FORMULA = /^[=+\-@\t\r]/;

function cell(value: string): string {
	const safe = FORMULA.test(value) ? `'${value}` : value;
	return /[",;\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function itemsToCsv(items: readonly CsvItem[]): string {
	const rows = [['name', 'description'], ...items.map((item) => [item.name, item.description])];
	// The byte order mark makes Excel read the file as UTF-8.
	return `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}

/** RFC 4180 records: quoted cells may hold delimiters, quotes (doubled) and line breaks. */
export function parseCsv(source: string, delimiter: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let value = '';
	let quoted = false;
	for (let i = 0; i < source.length; i++) {
		const char = source[i];
		if (quoted) {
			if (char !== '"') value += char;
			else if (source[i + 1] === '"') value += source[++i];
			else quoted = false;
		} else if (char === '"' && value === '') {
			quoted = true;
		} else if (char === delimiter) {
			row.push(value);
			value = '';
		} else if (char === '\n' || char === '\r') {
			if (char === '\r' && source[i + 1] === '\n') i++;
			rows.push([...row, value]);
			row = [];
			value = '';
		} else {
			value += char;
		}
	}
	if (value !== '' || row.length > 0) rows.push([...row, value]);
	return rows;
}

/**
 * Reads an item list. Needs a `name` column; `description` is optional and other columns are
 * ignored. Comma or semicolon (what Excel writes in many countries) separated.
 */
export function parseItemsCsv(source: string): Result<CsvItem[], CsvError> {
	const content = source.replace(/^\uFEFF/, '');
	const headerLine = content.split(/\r?\n/, 1)[0];
	const rows = parseCsv(content, headerLine.includes(';') ? ';' : ',');
	const header = (rows[0] ?? []).map((title) => title.trim().toLowerCase());
	const nameColumn = header.indexOf('name');
	const descriptionColumn = header.indexOf('description');
	if (nameColumn < 0) return { ok: false, error: { code: 'header', row: 1 } };

	const unescape = (value = '') =>
		value.startsWith("'") && FORMULA.test(value.slice(1)) ? value.slice(1) : value;
	const items = new Map<string, CsvItem>();
	for (const [i, row] of rows.entries()) {
		if (i === 0 || row.every((value) => value.trim() === '')) continue;
		const parsed = parseItem(unescape(row[nameColumn]), unescape(row[descriptionColumn]));
		if (!parsed.ok || items.has(parsed.value.name)) {
			return { ok: false, error: { code: 'row', row: i + 1 } };
		}
		const { name, description } = parsed.value;
		items.set(name, { name, description });
	}
	return { ok: true, value: [...items.values()] };
}
