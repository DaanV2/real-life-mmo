import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseDocument } from '#lib/domain/transfer/document.ts';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`, a map for the uploads.
const holder: { db: unknown; files: Map<string, Buffer> } = vi.hoisted(() => ({
	db: undefined,
	files: new Map()
}));
vi.mock('./db', () => ({ getDb: () => holder.db }));
vi.mock('./uploads', () => ({
	isSafeFileName: () => true,
	uploadUrl: (category: string, name: string) => `/uploads/${category}/${name}`,
	readUpload: (category: string, name: string) =>
		Promise.resolve(holder.files.get(`${category}/${name}`) ?? null),
	saveImage: (category: string, bytes: Buffer) => {
		const name = `import-${holder.files.size}.png`;
		holder.files.set(`${category}/${name}`, bytes);
		return Promise.resolve({ name });
	},
	deleteUpload: (category: string, name: string) => {
		holder.files.delete(`${category}/${name}`);
		return Promise.resolve();
	}
}));

import { hashPassword, verifyPassword } from './auth';
import { insertCampaign, setTvPanelHidden } from './campaigns';
import { listCurrencies, setCoin } from './currencies';
import { createItem, giveItem, listInventory, listItems } from './items';
import { exportCampaign, importCampaign, importItems } from './transfer';

const { campaigns, characters, characterEffects, scenes, statusEffects, templates, users } = schema;
const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${'a'.repeat(22)}$${'b'.repeat(43)}`;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;
	holder.files.clear();
	holder.files.set('item-icons/sword.png', Buffer.from('sword'));

	const template = db
		.insert(templates)
		.values({
			body: {
				name: 'Homebrew',
				modifier: 'flat',
				proficiency: 'none',
				initiative: 'ordered',
				speciesLabel: 'Species',
				classLabel: 'Class',
				abilityFields: { cost: 'Cost', range: null },
				attributes: [{ key: 'grit', label: 'Grit', min: 0, max: 5, default: 1 }],
				resources: [{ key: 'hp', label: 'HP', display: 'bar', color: 'hp', defaultMax: 10 }],
				stats: [],
				suggestions: { species: ['Faun'], classes: [] }
			}
		})
		.returning()
		.get();
	campaignId = insertCampaign(db, {
		name: 'Quest',
		templateId: template.id,
		activate: true,
		signupMode: 'closed'
	}).id;
	setTvPanelHidden(campaignId, 'qr', true);

	const hero = db
		.insert(users)
		.values({ username: 'aria', displayName: 'Aria', passwordHash: HASH, campaignId })
		.returning()
		.get();
	db.insert(characters)
		.values({
			userId: hero.id,
			species: 'Faun',
			level: 3,
			attributes: { grit: 2 },
			resources: { hp: { current: 4, max: 10 } },
			completedAt: new Date()
		})
		.run();

	createItem(campaignId, { name: 'Sword', description: 'Sharp', icon: 'sword.png' });
	createItem(campaignId, { name: 'Charm', description: '' }, hero.id);
	giveItem(campaignId, hero.id, listItems(campaignId)[1].id, 2);
	setCoin(campaignId, hero.id, listCurrencies(campaignId)[0].id, 25000000);
	const effect = db.insert(statusEffects).values({ campaignId, name: 'Blessed' }).returning().get();
	db.insert(characterEffects).values({ userId: hero.id, effectId: effect.id, roundsLeft: 3 }).run();
	const scene = db.insert(scenes).values({ campaignId, title: 'Tavern' }).returning().get();
	db.update(campaigns).set({ activeSceneId: scene.id }).where(eq(campaigns.id, campaignId)).run();
});

/** Export, then read the text back the way the import page does. */
async function exported(options = { characters: true, images: true }) {
	const doc = await exportCampaign(campaignId, options);
	const parsed = parseDocument(JSON.stringify(doc));
	if (!parsed.ok) throw new Error(`export does not parse: ${parsed.error.where}`);
	return parsed.value;
}

const newCampaign = () => db.select().from(campaigns).all().at(-1)!;

describe('campaign export and import', () => {
	it('round-trips a campaign, its characters and images into a new campaign', async () => {
		const doc = await exported();
		holder.files.clear();

		const summary = await importCampaign(doc, { characters: true, activate: false });

		expect(summary).toMatchObject({ items: 2, scenes: 1, characters: 1, skipped: [] });
		const copy = newCampaign();
		expect(copy.id).not.toBe(campaignId);
		expect(copy.signupMode).toBe('closed');
		// The same custom template is reused rather than duplicated.
		expect(db.select().from(templates).all()).toHaveLength(1);
		const again = (await exportCampaign(copy.id, { characters: true, images: true }))!;
		const icon = again.items.find((item) => item.name === 'Sword')!.icon!;
		expect(holder.files.get(`item-icons/${icon}`)?.toString()).toBe('sword');
		expect({ ...again, images: undefined, items: [] }).toEqual({
			...doc,
			images: undefined,
			items: []
		});
		expect(again.items.find((item) => item.name === 'Charm')?.createdBy).toBe('Aria');
		const hero = db.select().from(users).where(eq(users.campaignId, copy.id)).get()!;
		expect(listInventory(hero.id)).toMatchObject([{ name: 'Sword', quantity: 2 }]);
	});

	it('keeps a real password hash, so players can still sign in', async () => {
		db.update(users)
			.set({ passwordHash: await hashPassword('open sesame') })
			.run();

		await importCampaign(await exported(), { characters: true, activate: false });

		const copy = db.select().from(users).where(eq(users.campaignId, newCampaign().id)).get()!;
		await expect(verifyPassword(copy.passwordHash, 'open sesame')).resolves.toBe(true);
	});

	it('leaves characters out of the export or the import on request', async () => {
		const without = await exported({ characters: false, images: false });
		expect(without.characters).toBeUndefined();
		expect(without.images).toBeUndefined();
		expect(without.items.every((item) => item.createdBy === null)).toBe(true);

		const summary = await importCampaign(await exported(), { characters: false, activate: false });
		expect(summary.characters).toBe(0);
		expect(db.select().from(users).all()).toHaveLength(1);
	});

	it('skips a character whose name a staff account uses', async () => {
		const doc = await exported();
		db.insert(users).values({ username: 'aria', passwordHash: HASH, role: 'gm' }).run();

		const summary = await importCampaign(doc, { characters: true, activate: false });

		expect(summary).toMatchObject({ characters: 0, skipped: ['Aria'] });
	});

	it('leaves nothing behind when the import fails', async () => {
		const doc = await exported();
		holder.files.clear();
		// Not something the parser lets through; it only has to make the transaction fail.
		doc.scenes.push({ ...doc.scenes[0], title: null as unknown as string });

		await expect(importCampaign(doc, { characters: true, activate: true })).rejects.toThrow();

		expect(db.select().from(campaigns).all()).toHaveLength(1);
		expect(holder.files.size).toBe(0);
	});
});

describe('importItems', () => {
	it('adds new items and only rewrites existing ones when asked', () => {
		const rows = [
			{ name: 'Sword', description: 'Blunt' },
			{ name: 'Torch', description: '' }
		];
		expect(importItems(campaignId, rows, { update: false })).toEqual({
			added: 1,
			updated: 0,
			skipped: 1
		});
		expect(importItems(campaignId, rows, { update: true })).toEqual({
			added: 0,
			updated: 1,
			skipped: 1
		});
		const sword = listItems(campaignId).find((item) => item.name === 'Sword');
		expect(sword).toMatchObject({ description: 'Blunt', icon: 'sword.png' });
	});
});
