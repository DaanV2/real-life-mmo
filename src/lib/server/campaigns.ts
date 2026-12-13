import { asc, eq } from 'drizzle-orm';
import { generateInviteCode } from '#lib/domain/auth/invite-code.ts';
import type { CurrencyInput } from '#lib/domain/currency/currency.ts';
import { TV_PANELS, type TvPanel } from '#lib/domain/scene/tv-panels.ts';
import { findBuiltinTemplate, type RuleTemplate } from '#lib/domain/template/index.ts';
import { seedCurrencies } from './currencies';
import { getCustomTemplate } from './templates';
import { getDb, type DbExecutor } from './db';
import { campaigns, settings, type Campaign, type SignupMode } from './db/schema';

const ACTIVE_CAMPAIGN_KEY = 'active_campaign_id';

export const CAMPAIGN_NAME_MAX = 60;

/** Campaign name: trimmed, 1–60 characters. Returns null when invalid. */
export function cleanCampaignName(raw: string): string | null {
	const name = raw.trim().replace(/\s+/g, ' ');
	return name.length > 0 && name.length <= CAMPAIGN_NAME_MAX ? name : null;
}

/** Template for an id: a built-in one, or a custom one stored in the DB. */
export function findTemplate(id: string): RuleTemplate | undefined {
	return findBuiltinTemplate(id) ?? getCustomTemplate(id);
}

function readSetting<T>(db: DbExecutor, key: string): T | undefined {
	const row = db.select().from(settings).where(eq(settings.key, key)).get();
	return row ? (JSON.parse(row.value) as T) : undefined;
}

function writeSetting(db: DbExecutor, key: string, value: unknown): void {
	const json = JSON.stringify(value);
	db.insert(settings)
		.values({ key, value: json })
		.onConflictDoUpdate({ target: settings.key, set: { value: json, updatedAt: new Date() } })
		.run();
}

export function listCampaigns(): Campaign[] {
	return getDb().select().from(campaigns).orderBy(asc(campaigns.createdAt)).all();
}

export function getCampaign(id: string): Campaign | undefined {
	return getDb().select().from(campaigns).where(eq(campaigns.id, id)).get();
}

export function getActiveCampaign(db: DbExecutor = getDb()): Campaign | undefined {
	const id = readSetting<string>(db, ACTIVE_CAMPAIGN_KEY);
	return id ? db.select().from(campaigns).where(eq(campaigns.id, id)).get() : undefined;
}

/**
 * Inserts a campaign with a fresh invite code. Synchronous so it can run inside a
 * better-sqlite3 transaction (pass the transaction as `db`).
 */
export function insertCampaign(
	db: DbExecutor,
	values: {
		name: string;
		templateId: string;
		activate: boolean;
		signupMode?: SignupMode;
		/** Starting coin types; the default "Gold" when left out or empty. */
		coins?: CurrencyInput[];
	}
): Campaign {
	const campaign = db
		.insert(campaigns)
		.values({
			name: values.name,
			templateId: values.templateId,
			signupMode: values.signupMode,
			inviteCode: generateInviteCode()
		})
		.returning()
		.get();
	seedCurrencies(db, campaign.id, values.coins?.length ? values.coins : undefined);
	if (values.activate) writeSetting(db, ACTIVE_CAMPAIGN_KEY, campaign.id);
	return campaign;
}

export function createCampaign(values: { name: string; templateId: string; activate: boolean }) {
	return getDb().transaction((tx) => insertCampaign(tx, values));
}

/** Makes a campaign the active one. Returns false when it does not exist. */
export function setActiveCampaign(id: string): boolean {
	const db = getDb();
	if (!getCampaign(id)) return false;
	writeSetting(db, ACTIVE_CAMPAIGN_KEY, id);
	return true;
}

export function regenerateInviteCode(id: string): void {
	getDb()
		.update(campaigns)
		.set({ inviteCode: generateInviteCode() })
		.where(eq(campaigns.id, id))
		.run();
}

export function setSignupMode(id: string, mode: SignupMode): void {
	getDb().update(campaigns).set({ signupMode: mode }).where(eq(campaigns.id, id)).run();
}

// The QR keeps its original key so campaigns that already hid it stay hidden.
const tvPanelKey = (campaignId: string, panel: TvPanel) =>
	panel === 'qr' ? `join_qr_hidden:${campaignId}` : `tv_hidden:${panel}:${campaignId}`;

/** The TV panels the GM hid for this campaign (stored in `settings`). */
export function hiddenTvPanels(campaignId: string): TvPanel[] {
	const db = getDb();
	return TV_PANELS.filter(
		(panel) => readSetting<boolean>(db, tvPanelKey(campaignId, panel)) === true
	);
}

export function setTvPanelHidden(
	campaignId: string,
	panel: TvPanel,
	hidden: boolean,
	db: DbExecutor = getDb()
): void {
	writeSetting(db, tvPanelKey(campaignId, panel), hidden);
}
