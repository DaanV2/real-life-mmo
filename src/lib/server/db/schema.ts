import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// After changing this file run `npm run db:generate` to create a new migration in ./drizzle.
// Migrations are applied automatically when the server starts.

export const ROLES = ['gm', 'player', 'display'] as const;
export type Role = (typeof ROLES)[number];

export const users = sqliteTable('users', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	/** Stored lowercased; see normalizeUsername(). */
	username: text('username').notNull().unique(),
	passwordHash: text('password_hash').notNull(),
	role: text('role', { enum: ROLES }).notNull().default('player'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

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
