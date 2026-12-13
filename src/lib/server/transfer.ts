// Campaign export and import (presets and backups). The file format and its validation live in
// #lib/domain/transfer/document.ts.
import { asc, eq } from 'drizzle-orm';
import { normalizeCharacterName } from '#lib/domain/auth/auth-rules.ts';
import { findBuiltinTemplate } from '#lib/domain/template/index.ts';
import {
	EXPORT_FORMAT,
	EXPORT_VERSION,
	type ExportCharacter,
	type ExportDocument,
	type ExportImages
} from '#lib/domain/transfer/document.ts';
import type { CsvItem } from '#lib/domain/transfer/items-csv.ts';
import type { UploadCategory } from '#lib/domain/upload/upload-rules.ts';
import { findStaffUser } from './auth';
import { getCampaign, hiddenTvPanels, insertCampaign, setTvPanelHidden } from './campaigns';
import { getCoins, listCurrencies, writeCoin } from './currencies';
import { getDb } from './db';
import {
	campaigns,
	characterEffects,
	characters,
	inventoryEntries,
	items,
	scenes,
	statusEffects,
	templates,
	users,
	type User
} from './db/schema';
import { createItem, listItems, updateItem } from './items';
import { listScenes } from './scenes';
import { deleteUpload, readUpload, saveImage } from './uploads';

interface Reference {
	category: UploadCategory;
	name: string;
}

/** Every uploaded file a document refers to. */
function imageReferences(doc: ExportDocument): Reference[] {
	const references = [
		...doc.items.map((item) => ({ category: 'item-icons' as const, name: item.icon })),
		...doc.effects.map((effect) => ({ category: 'status-icons' as const, name: effect.icon })),
		...doc.scenes.map((scene) => ({ category: 'backgrounds' as const, name: scene.background })),
		...(doc.characters ?? []).map((c) => ({ category: 'portraits' as const, name: c.portrait }))
	];
	return references.filter((reference): reference is Reference => reference.name !== null);
}

/** Base64 of the referenced files; missing ones are left out. */
async function collectImages(doc: ExportDocument): Promise<ExportImages> {
	const images: ExportImages = {};
	for (const { category, name } of imageReferences(doc)) {
		if (images[category]?.[name]) continue;
		const bytes = await readUpload(category, name);
		if (bytes) (images[category] ??= {})[name] = bytes.toString('base64');
	}
	return images;
}

function exportCharacter(
	user: User,
	names: {
		items: Map<string, string>;
		coins: Map<string, string>;
		effects: Map<string, string>;
	}
): ExportCharacter {
	const db = getDb();
	const sheet = db.select().from(characters).where(eq(characters.userId, user.id)).get();
	const carried = db
		.select()
		.from(inventoryEntries)
		.where(eq(inventoryEntries.userId, user.id))
		.all();
	const active = db
		.select()
		.from(characterEffects)
		.where(eq(characterEffects.userId, user.id))
		.all();
	return {
		name: user.displayName,
		passwordHash: user.passwordHash,
		completed: !!sheet?.completedAt,
		species: sheet?.species ?? '',
		className: sheet?.className ?? '',
		level: sheet?.level ?? 1,
		portrait: sheet?.portrait ?? null,
		attributes: sheet?.attributes ?? {},
		resources: sheet?.resources ?? {},
		stats: sheet?.stats ?? {},
		abilities: sheet?.abilities ?? [],
		inventory: carried.map((entry) => ({
			item: names.items.get(entry.itemId)!,
			quantity: entry.quantity,
			equipped: entry.equipped
		})),
		coins: Object.fromEntries(
			Object.entries(getCoins(user.id)).map(([id, amount]) => [names.coins.get(id)!, amount])
		),
		effects: active.map((entry) => ({
			effect: names.effects.get(entry.effectId)!,
			rounds: entry.roundsLeft
		}))
	};
}

/**
 * One campaign as an export document, or undefined when it does not exist. Characters (with their
 * password hashes, inventories, coins and effects) and image files are optional.
 */
export async function exportCampaign(
	campaignId: string,
	options: { characters: boolean; images: boolean }
): Promise<ExportDocument | undefined> {
	const db = getDb();
	const campaign = getCampaign(campaignId);
	if (!campaign) return undefined;

	const custom = findBuiltinTemplate(campaign.templateId)
		? undefined
		: db.select().from(templates).where(eq(templates.id, campaign.templateId)).get();
	const coins = listCurrencies(campaignId);
	const library = listItems(campaignId);
	const effects = db
		.select()
		.from(statusEffects)
		.where(eq(statusEffects.campaignId, campaignId))
		.orderBy(asc(statusEffects.name))
		.all();
	// Without characters in the file, the items they made become the GM's.
	const players = options.characters
		? db
				.select()
				.from(users)
				.where(eq(users.campaignId, campaignId))
				.orderBy(asc(users.displayName))
				.all()
		: [];
	const creators = new Map(players.map((user) => [user.id, user.displayName]));

	const doc: ExportDocument = {
		format: EXPORT_FORMAT,
		version: EXPORT_VERSION,
		campaign: {
			name: campaign.name,
			signupMode: campaign.signupMode,
			hiddenTvPanels: hiddenTvPanels(campaignId)
		},
		template: custom ? { custom: custom.body } : { builtin: campaign.templateId },
		currencies: coins.map(({ name, abbreviation, value }) => ({ name, abbreviation, value })),
		items: library.map((item) => ({
			name: item.name,
			description: item.description,
			icon: item.icon,
			createdBy: (item.createdBy && creators.get(item.createdBy)) || null
		})),
		effects: effects.map(({ name, description, icon }) => ({ name, description, icon })),
		scenes: listScenes(campaignId).map((scene) => ({
			title: scene.title,
			description: scene.description,
			background: scene.background,
			active: scene.id === campaign.activeSceneId
		}))
	};

	if (options.characters) {
		const names = {
			items: new Map(library.map((item) => [item.id, item.name])),
			coins: new Map(coins.map((coin) => [coin.id, coin.name])),
			effects: new Map(effects.map((effect) => [effect.id, effect.name]))
		};
		doc.characters = players.map((user) => exportCharacter(user, names));
	}

	if (options.images) doc.images = await collectImages(doc);
	return doc;
}

export interface ImportSummary {
	campaignName: string;
	items: number;
	scenes: number;
	characters: number;
	/** Names of characters left out because the GM or TV account already uses them. */
	skipped: string[];
}

/**
 * Makes the images of a document available on this computer. Returns a lookup from the name in the
 * file to the name on disk (null when there is no such image) and the files that were written.
 */
async function restoreImages(doc: ExportDocument) {
	const stored = new Map<string, string>();
	const written: Reference[] = [];
	for (const { category, name } of imageReferences(doc)) {
		const key = `${category}/${name}`;
		if (stored.has(key)) continue;
		const existing = await readUpload(category, name);
		if (existing) stored.set(key, name);
		const encoded = doc.images?.[category]?.[name];
		if (!encoded) continue;
		const bytes = Buffer.from(encoded, 'base64');
		// Importing on the computer it came from reuses the file instead of copying it.
		if (existing?.equals(bytes)) continue;
		const saved = await saveImage(category, bytes, 'import');
		if (saved) {
			stored.set(key, saved.name);
			written.push({ category, name: saved.name });
		} else {
			stored.delete(key);
		}
	}
	const find = (category: UploadCategory, name: string | null) =>
		name ? (stored.get(`${category}/${name}`) ?? null) : null;
	return { find, written };
}

/**
 * Creates a new campaign from a parsed document; existing campaigns are never changed. All or
 * nothing: one transaction, and copied images are removed again if it fails.
 */
export async function importCampaign(
	doc: ExportDocument,
	options: { characters: boolean; activate: boolean }
): Promise<ImportSummary> {
	const wanted = options.characters ? (doc.characters ?? []) : [];
	// Staff accounts win at login, so a character with the same name could never sign in.
	const incoming = wanted.filter((c) => !findStaffUser(normalizeCharacterName(c.name)));
	const skipped = wanted.filter((c) => !incoming.includes(c)).map((c) => c.name);
	const images = await restoreImages({ ...doc, characters: incoming });

	try {
		getDb().transaction((tx) => {
			let templateId: string;
			if ('builtin' in doc.template) {
				templateId = doc.template.builtin;
			} else {
				const body = doc.template.custom;
				const same = tx
					.select()
					.from(templates)
					.all()
					.find((row) => JSON.stringify(row.body) === JSON.stringify(body));
				templateId = same?.id ?? tx.insert(templates).values({ body }).returning().get().id;
			}

			const campaignId = insertCampaign(tx, {
				name: doc.campaign.name,
				templateId,
				activate: options.activate,
				signupMode: doc.campaign.signupMode,
				coins: doc.currencies
			}).id;
			for (const panel of doc.campaign.hiddenTvPanels) {
				setTvPanelHidden(campaignId, panel, true, tx);
			}

			for (const scene of doc.scenes) {
				const { id } = tx
					.insert(scenes)
					.values({
						campaignId,
						title: scene.title,
						description: scene.description,
						background: images.find('backgrounds', scene.background)
					})
					.returning({ id: scenes.id })
					.get();
				if (scene.active) {
					tx.update(campaigns).set({ activeSceneId: id }).where(eq(campaigns.id, campaignId)).run();
				}
			}

			const effectIds = new Map<string, string>();
			for (const effect of doc.effects) {
				const { id } = tx
					.insert(statusEffects)
					.values({ ...effect, campaignId, icon: images.find('status-icons', effect.icon) })
					.returning({ id: statusEffects.id })
					.get();
				effectIds.set(effect.name, id);
			}

			const userIds = new Map<string, string>();
			for (const character of incoming) {
				const { id } = tx
					.insert(users)
					.values({
						username: normalizeCharacterName(character.name),
						displayName: character.name,
						passwordHash: character.passwordHash,
						role: 'player',
						campaignId
					})
					.returning({ id: users.id })
					.get();
				userIds.set(character.name, id);
			}

			const itemIds = new Map<string, string>();
			for (const item of doc.items) {
				const { id } = tx
					.insert(items)
					.values({
						campaignId,
						name: item.name,
						description: item.description,
						icon: images.find('item-icons', item.icon),
						createdBy: (item.createdBy && userIds.get(item.createdBy)) || null
					})
					.returning({ id: items.id })
					.get();
				itemIds.set(item.name, id);
			}

			const coinIds = new Map(listCurrencies(campaignId, tx).map((coin) => [coin.name, coin.id]));
			for (const character of incoming) {
				const userId = userIds.get(character.name)!;
				tx.insert(characters)
					.values({
						userId,
						species: character.species,
						className: character.className,
						level: character.level,
						portrait: images.find('portraits', character.portrait),
						attributes: character.attributes,
						resources: character.resources,
						stats: character.stats,
						abilities: character.abilities,
						completedAt: character.completed ? new Date() : null
					})
					.run();
				for (const entry of character.inventory) {
					tx.insert(inventoryEntries)
						.values({
							userId,
							itemId: itemIds.get(entry.item)!,
							quantity: entry.quantity,
							equipped: entry.equipped
						})
						.run();
				}
				for (const [name, amount] of Object.entries(character.coins)) {
					writeCoin(tx, userId, coinIds.get(name)!, amount);
				}
				for (const entry of character.effects) {
					tx.insert(characterEffects)
						.values({ userId, effectId: effectIds.get(entry.effect)!, roundsLeft: entry.rounds })
						.run();
				}
			}
		});
	} catch (thrown) {
		await Promise.all(images.written.map(({ category, name }) => deleteUpload(category, name)));
		throw thrown;
	}

	return {
		campaignName: doc.campaign.name,
		items: doc.items.length,
		scenes: doc.scenes.length,
		characters: incoming.length,
		skipped
	};
}

/**
 * Adds the CSV's items to a campaign's library. Items whose name exists are left alone, or get the
 * CSV's description when `update` is set.
 */
export function importItems(
	campaignId: string,
	rows: CsvItem[],
	options: { update: boolean }
): { added: number; updated: number; skipped: number } {
	const existing = new Map(listItems(campaignId).map((item) => [item.name, item]));
	const counts = { added: 0, updated: 0, skipped: 0 };
	for (const row of rows) {
		const item = existing.get(row.name);
		if (!item) {
			if (createItem(campaignId, row).ok) counts.added++;
		} else if (options.update && item.description !== row.description) {
			if (updateItem(campaignId, item.id, row).ok) counts.updated++;
		} else {
			counts.skipped++;
		}
	}
	return counts;
}
