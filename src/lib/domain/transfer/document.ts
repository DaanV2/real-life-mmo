// The export file: one campaign as a JSON document, used for presets and backups. `parseDocument`
// checks an untrusted file with the same limits the app applies when the data is typed in, so
// files may also be written by hand. Pure, so it is unit tested without a DB.

import type { Result } from '#lib/result.ts';
import {
	cleanCharacterName,
	normalizeCharacterName,
	validateCharacterName
} from '#lib/domain/auth/auth-rules.ts';
import {
	ABILITIES_MAX,
	DESCRIPTION_MAX,
	EFFECT_NAME_MAX,
	EFFECT_ROUNDS_MAX,
	LEVEL_MAX,
	LEVEL_MIN,
	RESOURCE_MAX,
	STAT_MAX,
	STAT_MIN,
	TEXT_MAX,
	type Ability,
	type Resource
} from '#lib/domain/character/character.ts';
import { parseCurrency, type CurrencyInput } from '#lib/domain/currency/currency.ts';
import { parseItem } from '#lib/domain/inventory/inventory.ts';
import { cleanScene } from '#lib/domain/scene/scene.ts';
import { TV_PANELS, type TvPanel } from '#lib/domain/scene/tv-panels.ts';
import { findBuiltinTemplate } from '#lib/domain/template/index.ts';
import {
	parseTemplateInput,
	templateToInput,
	type TemplateBody
} from '#lib/domain/template/custom.ts';
import {
	UPLOAD_CATEGORIES,
	isSafeFileName,
	type UploadCategory
} from '#lib/domain/upload/upload-rules.ts';

export const EXPORT_FORMAT = 'real-life-mmo';
export const EXPORT_VERSION = 1;
export const EXPORT_CAMPAIGN_NAME_MAX = 60;
// Trades can add up stacks and purses past what a form accepts, and a backup must still load.
const AMOUNT_MAX = 1_000_000_000;

export type SignupModeValue = 'invite' | 'open' | 'closed';
const SIGNUP_MODE_VALUES: readonly SignupModeValue[] = ['invite', 'open', 'closed'];

export interface ExportItem {
	name: string;
	description: string;
	icon: string | null;
	/** Name of the character who made it; null for GM items. */
	createdBy: string | null;
}

export interface ExportEffect {
	name: string;
	description: string;
	icon: string | null;
}

export interface ExportScene {
	title: string;
	description: string;
	background: string | null;
	active: boolean;
}

export interface ExportCharacter {
	name: string;
	/** argon2 hash, so players keep their password after a restore. */
	passwordHash: string;
	completed: boolean;
	species: string;
	className: string;
	level: number;
	portrait: string | null;
	attributes: Record<string, number>;
	resources: Record<string, Resource>;
	stats: Record<string, number>;
	abilities: Ability[];
	inventory: Array<{ item: string; quantity: number; equipped: boolean }>;
	/** Coin name -> amount. */
	coins: Record<string, number>;
	effects: Array<{ effect: string; rounds: number | null }>;
}

/** Base64 file contents per upload category, keyed by file name. */
export type ExportImages = Partial<Record<UploadCategory, Record<string, string>>>;

export interface ExportDocument {
	format: typeof EXPORT_FORMAT;
	version: typeof EXPORT_VERSION;
	campaign: { name: string; signupMode: SignupModeValue; hiddenTvPanels: TvPanel[] };
	template: { builtin: string } | { custom: TemplateBody };
	currencies: CurrencyInput[];
	items: ExportItem[];
	effects: ExportEffect[];
	scenes: ExportScene[];
	/** Absent when the export left characters out. */
	characters?: ExportCharacter[];
	images?: ExportImages;
}

export type DocumentErrorCode = 'not_export' | 'version' | 'invalid';

export interface DocumentError {
	code: DocumentErrorCode;
	/** Where in the file the problem is, e.g. `items[2].name`. */
	where: string;
}

/** Thrown inside the parser only; `parseDocument` turns it into a Result. */
class Invalid extends Error {
	constructor(readonly where: string) {
		super(where);
	}
}

type Json = Record<string, unknown>;

// The hash format this app writes (see server/auth.ts), with bounded cost parameters so a crafted
// file cannot make logging in arbitrarily expensive.
const PASSWORD_HASH =
	/^\$argon2id\$v=19\$m=(\d{1,6}),t=[1-9],p=[1-4]\$[A-Za-z0-9+/]{8,64}\$[A-Za-z0-9+/]{16,128}$/;
const PASSWORD_MEMORY_MAX = 65536;
const KEY = /^[a-z0-9_]{1,40}$/;

function object(value: unknown, where: string): Json {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Invalid(where);
	return value as Json;
}

/** An optional array of objects; missing means empty. */
function list<T>(value: unknown, where: string, read: (row: Json, where: string) => T): T[] {
	if (value === undefined) return [];
	if (!Array.isArray(value)) throw new Invalid(where);
	return value.map((row, i) => read(object(row, `${where}[${i}]`), `${where}[${i}]`));
}

function text(value: unknown, where: string, max = Infinity): string {
	if (value === undefined) return '';
	if (typeof value !== 'string' || value.length > max) throw new Invalid(where);
	return value;
}

function int(value: unknown, min: number, max: number, where: string): number {
	if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
		throw new Invalid(where);
	}
	return value;
}

function fileName(value: unknown, where: string): string | null {
	if (value === undefined || value === null) return null;
	if (typeof value !== 'string' || !isSafeFileName(value)) throw new Invalid(where);
	return value;
}

function unique<T>(rows: T[], name: (row: T) => string, where: string): T[] {
	const seen = new Set<string>();
	for (const [i, row] of rows.entries()) {
		if (seen.has(name(row))) throw new Invalid(`${where}[${i}].name`);
		seen.add(name(row));
	}
	return rows;
}

function numbers(value: unknown, where: string): Record<string, number> {
	if (value === undefined) return {};
	return Object.fromEntries(
		Object.entries(object(value, where)).map(([key, amount]) => {
			if (!KEY.test(key)) throw new Invalid(`${where}.${key}`);
			return [key, int(amount, STAT_MIN, STAT_MAX, `${where}.${key}`)];
		})
	);
}

function readTemplate(value: unknown): ExportDocument['template'] {
	const template = object(value, 'template');
	if (typeof template.builtin === 'string') {
		if (!findBuiltinTemplate(template.builtin)) throw new Invalid('template.builtin');
		return { builtin: template.builtin };
	}
	const custom = object(template.custom, 'template.custom') as unknown as TemplateBody;
	let body: TemplateBody | undefined;
	try {
		// The same validation the template editor uses; it keeps the keys sheets refer to.
		const parsed = parseTemplateInput(templateToInput(custom));
		if (parsed.ok) body = parsed.value;
	} catch {
		// templateToInput expects the right shape; anything else is reported below.
	}
	if (!body) throw new Invalid('template.custom');
	return { custom: body };
}

function readCurrency(row: Json, where: string): CurrencyInput {
	const parsed = parseCurrency(
		text(row.name, `${where}.name`),
		text(row.abbreviation, `${where}.abbreviation`),
		typeof row.value === 'number' ? String(row.value) : text(row.value, `${where}.value`)
	);
	if (!parsed.ok) throw new Invalid(where);
	return parsed.value;
}

function readItem(row: Json, where: string): ExportItem {
	const parsed = parseItem(
		text(row.name, `${where}.name`),
		text(row.description, `${where}.description`)
	);
	if (!parsed.ok) throw new Invalid(where);
	return {
		name: parsed.value.name,
		description: parsed.value.description,
		icon: fileName(row.icon, `${where}.icon`),
		createdBy: typeof row.createdBy === 'string' ? row.createdBy : null
	};
}

function readEffect(row: Json, where: string): ExportEffect {
	const name = text(row.name, `${where}.name`, EFFECT_NAME_MAX).trim();
	if (!name) throw new Invalid(`${where}.name`);
	return {
		name,
		description: text(row.description, `${where}.description`, DESCRIPTION_MAX),
		icon: fileName(row.icon, `${where}.icon`)
	};
}

function readScene(row: Json, where: string): ExportScene {
	const parsed = cleanScene({
		title: text(row.title, `${where}.title`),
		description: text(row.description, `${where}.description`)
	});
	if (!parsed.ok) throw new Invalid(where);
	return {
		...parsed.value,
		background: fileName(row.background, `${where}.background`),
		active: row.active === true
	};
}

/** Names a character may refer to. */
interface Names {
	items: Set<string>;
	coins: Set<string>;
	effects: Set<string>;
}

function readCharacter(row: Json, where: string, names: Names): ExportCharacter {
	if (validateCharacterName(row.name)) throw new Invalid(`${where}.name`);
	const hash = text(row.passwordHash, `${where}.passwordHash`);
	const cost = PASSWORD_HASH.exec(hash);
	if (!cost || Number(cost[1]) > PASSWORD_MEMORY_MAX) throw new Invalid(`${where}.passwordHash`);

	const known = (set: Set<string>, value: unknown, at: string): string => {
		if (typeof value !== 'string' || !set.has(value)) throw new Invalid(at);
		return value;
	};

	const resources = Object.fromEntries(
		Object.entries(object(row.resources ?? {}, `${where}.resources`)).map(([key, value]) => {
			const at = `${where}.resources.${key}`;
			if (!KEY.test(key)) throw new Invalid(at);
			const resource = object(value, at);
			return [
				key,
				{
					current: int(resource.current, 0, RESOURCE_MAX, `${at}.current`),
					max: int(resource.max, 0, RESOURCE_MAX, `${at}.max`)
				}
			];
		})
	);

	const abilities = list(row.abilities, `${where}.abilities`, (ability, at) => ({
		name: text(ability.name, `${at}.name`, TEXT_MAX),
		cost: text(ability.cost, `${at}.cost`, TEXT_MAX),
		range: text(ability.range, `${at}.range`, TEXT_MAX),
		description: text(ability.description, `${at}.description`, DESCRIPTION_MAX)
	}));
	if (abilities.length > ABILITIES_MAX) throw new Invalid(`${where}.abilities`);

	const inventory = list(row.inventory, `${where}.inventory`, (entry, at) => ({
		item: known(names.items, entry.item, `${at}.item`),
		quantity: int(entry.quantity, 1, AMOUNT_MAX, `${at}.quantity`),
		equipped: entry.equipped === true
	}));
	if (new Set(inventory.map((entry) => entry.item)).size !== inventory.length) {
		throw new Invalid(`${where}.inventory`);
	}

	const coins = Object.fromEntries(
		Object.entries(object(row.coins ?? {}, `${where}.coins`)).map(([name, amount]) => [
			known(names.coins, name, `${where}.coins.${name}`),
			int(amount, 0, AMOUNT_MAX, `${where}.coins.${name}`)
		])
	);

	return {
		name: cleanCharacterName(row.name as string),
		passwordHash: hash,
		completed: row.completed === true,
		species: text(row.species, `${where}.species`, TEXT_MAX),
		className: text(row.className, `${where}.className`, TEXT_MAX),
		level: int(row.level ?? 1, LEVEL_MIN, LEVEL_MAX, `${where}.level`),
		portrait: fileName(row.portrait, `${where}.portrait`),
		attributes: numbers(row.attributes, `${where}.attributes`),
		resources,
		stats: numbers(row.stats, `${where}.stats`),
		abilities,
		inventory,
		coins,
		effects: list(row.effects, `${where}.effects`, (entry, at) => ({
			effect: known(names.effects, entry.effect, `${at}.effect`),
			rounds:
				entry.rounds === null || entry.rounds === undefined
					? null
					: int(entry.rounds, 1, EFFECT_ROUNDS_MAX, `${at}.rounds`)
		}))
	};
}

function readImages(value: unknown): ExportImages | undefined {
	if (value === undefined) return undefined;
	const images = object(value, 'images');
	const result: ExportImages = {};
	for (const category of UPLOAD_CATEGORIES) {
		if (images[category] === undefined) continue;
		result[category] = Object.fromEntries(
			Object.entries(object(images[category], `images.${category}`)).map(([name, data]) => {
				if (!isSafeFileName(name) || typeof data !== 'string') {
					throw new Invalid(`images.${category}.${name}`);
				}
				return [name, data];
			})
		);
	}
	return result;
}

function readDocument(raw: Json): ExportDocument {
	const campaign = object(raw.campaign, 'campaign');
	const name = text(campaign.name, 'campaign.name').trim().replace(/\s+/g, ' ');
	if (!name || name.length > EXPORT_CAMPAIGN_NAME_MAX) throw new Invalid('campaign.name');
	const hidden = Array.isArray(campaign.hiddenTvPanels) ? campaign.hiddenTvPanels : [];

	const currencies = unique(
		list(raw.currencies, 'currencies', readCurrency),
		(coin) => coin.name,
		'currencies'
	);
	const items = unique(list(raw.items, 'items', readItem), (item) => item.name, 'items');
	const effects = unique(
		list(raw.effects, 'effects', readEffect),
		(effect) => effect.name,
		'effects'
	);
	const names: Names = {
		items: new Set(items.map((item) => item.name)),
		coins: new Set(currencies.map((coin) => coin.name)),
		effects: new Set(effects.map((effect) => effect.name))
	};

	const document: ExportDocument = {
		format: EXPORT_FORMAT,
		version: EXPORT_VERSION,
		campaign: {
			name,
			signupMode: SIGNUP_MODE_VALUES.find((mode) => mode === campaign.signupMode) ?? 'invite',
			hiddenTvPanels: TV_PANELS.filter((panel) => hidden.includes(panel))
		},
		template: readTemplate(raw.template),
		currencies,
		items,
		effects,
		scenes: list(raw.scenes, 'scenes', readScene),
		images: readImages(raw.images)
	};
	if (raw.characters !== undefined) {
		document.characters = unique(
			list(raw.characters, 'characters', (row, where) => readCharacter(row, where, names)),
			(character) => normalizeCharacterName(character.name),
			'characters'
		);
	}
	return document;
}

/** Parses the text of an export file. Never throws on bad input. */
export function parseDocument(source: string): Result<ExportDocument, DocumentError> {
	const fail = (code: DocumentErrorCode, where = '') => ({
		ok: false as const,
		error: { code, where }
	});
	let raw: Json;
	try {
		raw = object(JSON.parse(source.replace(/^\uFEFF/, '')), '');
	} catch {
		return fail('not_export');
	}
	if (raw.format !== EXPORT_FORMAT) return fail('not_export');
	if (raw.version !== EXPORT_VERSION) return fail('version');
	try {
		return { ok: true, value: readDocument(raw) };
	} catch (thrown) {
		if (thrown instanceof Invalid) return fail('invalid', thrown.where);
		throw thrown;
	}
}
