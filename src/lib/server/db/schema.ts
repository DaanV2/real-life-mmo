import { sql } from 'drizzle-orm';
import type { Ability, Resource } from '#lib/domain/character/character.ts';
import type { TemplateBody } from '#lib/domain/template/custom.ts';
import { MINIGAME_STATUSES, type MinigameParams } from '#lib/domain/minigame/minigame.ts';
import {
	index,
	integer,
	primaryKey,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';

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
	/** Scene shown on /scene and the TV (a `scenes` id; no FK so the tables can reference freely). */
	activeSceneId: text('active_scene_id'),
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

/** Custom rule templates made by the GM (built-ins live in code). Referenced by `campaigns.templateId`. */
export const templates = sqliteTable('templates', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	body: text('body', { mode: 'json' }).$type<TemplateBody>().notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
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

/** A scene the GM sets for the table: background, title and flavour text on /scene and the TV. */
export const scenes = sqliteTable(
	'scenes',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description').notNull().default(''),
		/** File name in `${DATA_DIR}/uploads/backgrounds`, or null. */
		background: text('background'),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [index('scenes_campaign_id_idx').on(t.campaignId)]
);

export type Scene = typeof scenes.$inferSelect;
export type StatusEffect = typeof statusEffects.$inferSelect;
export type CharacterEffect = typeof characterEffects.$inferSelect;

/** Per-campaign item library the GM hands out. `icon` is filled once item icon uploads exist. */
export const items = sqliteTable(
	'items',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description').notNull().default(''),
		/** File name in `${DATA_DIR}/uploads/item-icons`; null shows the item's first letter. */
		icon: text('icon'),
		/** The player who made it (they may edit it while nobody else holds it); null for GM items. */
		createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [uniqueIndex('items_campaign_name_unique').on(t.campaignId, t.name)]
);

/** A stack of one item in a character's inventory. Quantity is always at least 1. */
export const inventoryEntries = sqliteTable(
	'inventory_entries',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		itemId: text('item_id')
			.notNull()
			.references(() => items.id, { onDelete: 'cascade' }),
		quantity: integer('quantity').notNull(),
		/** The owner marked this stack as worn or wielded. */
		equipped: integer('equipped', { mode: 'boolean' }).notNull().default(false)
	},
	(t) => [uniqueIndex('inventory_entries_user_item_unique').on(t.userId, t.itemId)]
);

export const TRADE_STATUSES = ['open', 'completed', 'cancelled'] as const;
export type TradeStatus = (typeof TRADE_STATUSES)[number];

/**
 * A trade between two characters. Either side changing its offer clears every lock and accept;
 * when both have accepted the swap runs in one transaction (see server/trades.ts).
 */
export const trades = sqliteTable(
	'trades',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		initiatorId: text('initiator_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		partnerId: text('partner_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		status: text('status', { enum: TRADE_STATUSES }).notNull().default('open'),
		initiatorLocked: integer('initiator_locked', { mode: 'boolean' }).notNull().default(false),
		partnerLocked: integer('partner_locked', { mode: 'boolean' }).notNull().default(false),
		initiatorAccepted: integer('initiator_accepted', { mode: 'boolean' }).notNull().default(false),
		partnerAccepted: integer('partner_accepted', { mode: 'boolean' }).notNull().default(false),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`),
		updatedAt: integer('updated_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [
		index('trades_initiator_idx').on(t.initiatorId),
		index('trades_partner_idx').on(t.partnerId)
	]
);

/** Items one side has put on the table. */
export const tradeOffers = sqliteTable(
	'trade_offers',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		tradeId: text('trade_id')
			.notNull()
			.references(() => trades.id, { onDelete: 'cascade' }),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		itemId: text('item_id')
			.notNull()
			.references(() => items.id, { onDelete: 'cascade' }),
		quantity: integer('quantity').notNull()
	},
	(t) => [uniqueIndex('trade_offers_unique').on(t.tradeId, t.userId, t.itemId)]
);

/**
 * A coin type of a campaign's currency system (copper, silver, gold...). `value` is what one coin
 * is worth in the smallest unit; it only orders and totals coins, trades never convert.
 */
export const currencies = sqliteTable(
	'currencies',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		/** Short label shown next to amounts (`gp`); may be empty. */
		abbreviation: text('abbreviation').notNull().default(''),
		value: integer('value').notNull().default(1),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [uniqueIndex('currencies_campaign_name_unique').on(t.campaignId, t.name)]
);

/** How many coins of one type a character carries. Rows with 0 are deleted. */
export const characterCoins = sqliteTable(
	'character_coins',
	{
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		currencyId: text('currency_id')
			.notNull()
			.references(() => currencies.id, { onDelete: 'cascade' }),
		amount: integer('amount').notNull()
	},
	(t) => [primaryKey({ columns: [t.userId, t.currencyId] })]
);

/** Coins one side has put on the table. */
export const tradeCoinOffers = sqliteTable(
	'trade_coin_offers',
	{
		tradeId: text('trade_id')
			.notNull()
			.references(() => trades.id, { onDelete: 'cascade' }),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		currencyId: text('currency_id')
			.notNull()
			.references(() => currencies.id, { onDelete: 'cascade' }),
		amount: integer('amount').notNull()
	},
	(t) => [primaryKey({ columns: [t.tradeId, t.userId, t.currencyId] })]
);

export type Item = typeof items.$inferSelect;
export type Currency = typeof currencies.$inferSelect;
export type InventoryEntry = typeof inventoryEntries.$inferSelect;
export type Trade = typeof trades.$inferSelect;

/** A 1-on-1 chat message between two users of the active campaign (players and the GM). */
export const chatMessages = sqliteTable(
	'chat_messages',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		fromUserId: text('from_user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		toUserId: text('to_user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		body: text('body').notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.default(sql`(unixepoch() * 1000)`),
		/** Set when the recipient opened the conversation; null while unread. */
		readAt: integer('read_at', { mode: 'timestamp_ms' })
	},
	(t) => [
		index('chat_messages_to_read_idx').on(t.toUserId, t.readAt),
		index('chat_messages_pair_idx').on(t.fromUserId, t.toUserId)
	]
);

export type ChatMessage = typeof chatMessages.$inferSelect;

/**
 * A minigame the GM sent to one player. `kind` is a key of MINIGAMES
 * (`#lib/domain/minigame/registry.ts`); `params` holds its settings and `seed` makes the puzzle the
 * same every time it is opened.
 */
export const minigames = sqliteTable(
	'minigames',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		fromUserId: text('from_user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		/** The player who plays it. */
		toUserId: text('to_user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		kind: text('kind').notNull(),
		params: text('params', { mode: 'json' }).$type<MinigameParams>().notNull(),
		seed: integer('seed').notNull(),
		status: text('status', { enum: MINIGAME_STATUSES }).notNull().default('pending'),
		/** Optional number the game reported with its result. */
		score: integer('score'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.default(sql`(unixepoch() * 1000)`),
		finishedAt: integer('finished_at', { mode: 'timestamp_ms' }),
		/** Set when the GM dismissed the result notice; null while it is still shown. */
		seenAt: integer('seen_at', { mode: 'timestamp_ms' })
	},
	(t) => [index('minigames_player_status_idx').on(t.campaignId, t.toUserId, t.status)]
);

export type Minigame = typeof minigames.$inferSelect;

export const INITIATIVE_MODE_VALUES = ['ordered', 'spotlight'] as const;

/**
 * The campaign's combat. One row per campaign, reused for every fight: `active` says whether one
 * is running. `activeCombatantId` is whose turn it is (ordered) or who holds the spotlight.
 */
export const encounters = sqliteTable(
	'encounters',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		mode: text('mode', { enum: INITIATIVE_MODE_VALUES }).notNull().default('ordered'),
		active: integer('active', { mode: 'boolean' }).notNull().default(false),
		round: integer('round').notNull().default(1),
		activeCombatantId: text('active_combatant_id'),
		/** GM Fear tracker (spotlight mode). Kept between fights. */
		fear: integer('fear').notNull().default(0)
	},
	(t) => [uniqueIndex('encounters_campaign_unique').on(t.campaignId)]
);

/** A PC (`userId` set) or NPC in the encounter. `position` is the turn order, 0 first. */
export const combatants = sqliteTable(
	'combatants',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		encounterId: text('encounter_id')
			.notNull()
			.references(() => encounters.id, { onDelete: 'cascade' }),
		userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
		/** NPC name; PCs show their character name instead. */
		name: text('name').notNull().default(''),
		initiative: integer('initiative').notNull().default(0),
		position: integer('position').notNull().default(0),
		/** When the player asked for the spotlight (ms since epoch), or null. */
		queuedAt: integer('queued_at')
	},
	(t) => [index('combatants_encounter_idx').on(t.encounterId)]
);

/** Combat log. `kind` + `data` are rendered with translated messages (see #lib/combat-log.ts). */
export const combatLog = sqliteTable(
	'combat_log',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		campaignId: text('campaign_id')
			.notNull()
			.references(() => campaigns.id, { onDelete: 'cascade' }),
		kind: text('kind').notNull(),
		data: text('data', { mode: 'json' })
			.$type<Record<string, string | number>>()
			.notNull()
			.default({}),
		createdAt: integer('created_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
	},
	(t) => [index('combat_log_campaign_idx').on(t.campaignId)]
);
