import { sql } from 'drizzle-orm';
import type { Ability, Resource } from '#lib/character.ts';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

// After changing this file run `npm run db:generate` to create a new migration in ./drizzle.
// Migrations are applied automatically when the server starts.

export const ROLES = ['gm', 'player', 'display'] as const;
export type Role = (typeof ROLES)[number];

/** `invite`: code required to sign up. `open`: anyone on the LAN. `closed`: no new players. */
export const SIGNUP_MODES = ['invite', 'open', 'closed'] as const;
export type SignupMode = (typeof SIGNUP_MODES)[number];

/** One campaign is active at a time (settings key `active_campaign_id`); the GM can switch. */
export const campaigns = sqliteTable('campaigns', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	/** Built-in template id (`dnd5e`, `daggerheart`) or a custom template id. */
	templateId: text('template_id').notNull(),
	/** Normalized (see #lib/invite-code.ts). */
	inviteCode: text('invite_code').notNull(),
	signupMode: text('signup_mode', { enum: SIGNUP_MODES }).notNull().default('invite'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

/**
 * Staff accounts (GM, TV display) have no campaign. Player accounts *are* characters: they belong
 * to one campaign and log in with their character name, unique within that campaign.
 */
export const users = sqliteTable(
	'users',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		/** Login key: normalizeUsername() for staff, normalizeCharacterName() for characters. */
		username: text('username').notNull(),
		/** As entered (character name with its capitals and spaces); shown in the UI. */
		displayName: text('display_name').notNull().default(''),
		passwordHash: text('password_hash').notNull(),
		role: text('role', { enum: ROLES }).notNull().default('player'),
		/** Null for staff; the character's campaign for players. */
		campaignId: text('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	// Two partial indexes: SQLite treats NULLs as distinct, so UNIQUE(campaign_id, username)
	// alone would let two staff accounts share a name.
	(t) => [
		uniqueIndex('users_staff_username_unique')
			.on(t.username)
			.where(sql`${t.campaignId} IS NULL`),
		uniqueIndex('users_campaign_username_unique')
			.on(t.campaignId, t.username)
			.where(sql`${t.campaignId} IS NOT NULL`)
	]
);

export const sessions = sqliteTable(
	'sessions',
	{
		/** SHA-256 hex of the session token; the raw token only lives in the cookie. */
		id: text('id').primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [index('sessions_user_id_idx').on(t.userId)]
);

/** Character sheet of a player account (1:1). Sheet values follow the campaign's rule template. */
export const characters = sqliteTable('characters', {
	userId: text('user_id')
		.primaryKey()
		.references(() => users.id, { onDelete: 'cascade' }),
	species: text('species').notNull().default(''),
	className: text('class_name').notNull().default(''),
	level: integer('level').notNull().default(1),
	/** File name in `${DATA_DIR}/uploads/portraits`, or null. */
	portrait: text('portrait'),
	attributes: text('attributes', { mode: 'json' })
		.$type<Record<string, number>>()
		.notNull()
		.default({}),
	resources: text('resources', { mode: 'json' })
		.$type<Record<string, Resource>>()
		.notNull()
		.default({}),
	stats: text('stats', { mode: 'json' }).$type<Record<string, number>>().notNull().default({}),
	abilities: text('abilities', { mode: 'json' }).$type<Ability[]>().notNull().default([]),
	/** Set when the creation wizard is finished; until then players are sent to /create. */
	completedAt: integer('completed_at', { mode: 'timestamp' }),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

/** Generic key/value store for app-wide settings (values are JSON-encoded). */
export const settings = sqliteTable('settings', {
	key: text('key').primaryKey(),
	value: text('value').notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type Character = typeof characters.$inferSelect;

/** Per-campaign library of status effects (Poisoned, Blessed...), reused when applying them. */
export const statusEffects = sqliteTable(
	'status_effects',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description').notNull().default(''),
		/** File name in `${DATA_DIR}/uploads/status-icons`; null until icon uploads exist. */
		icon: text('icon'),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [uniqueIndex('status_effects_campaign_name_unique').on(t.campaignId, t.name)]
);

/** An effect currently on a character. `roundsLeft` null means it lasts until removed. */
export const characterEffects = sqliteTable(
	'character_effects',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		effectId: text('effect_id')
			.notNull()
			.references(() => statusEffects.id, { onDelete: 'cascade' }),
		roundsLeft: integer('rounds_left'),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [index('character_effects_user_id_idx').on(t.userId)]
);

export type StatusEffect = typeof statusEffects.$inferSelect;
export type CharacterEffect = typeof characterEffects.$inferSelect;
