import { mkdirSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { DATA_DIR, MIGRATIONS_DIR } from '$app/env/private';
import * as schema from './schema';

export type DB = BetterSQLite3Database<typeof schema>;
/** The database or a transaction on it; use for helpers that must run inside `db.transaction()`. */
export type DbExecutor = BaseSQLiteDatabase<'sync', Database.RunResult, typeof schema>;

let instance: DB | undefined;
let sqlite: Database.Database | undefined;

/** Absolute path of the SQLite file: `${DATA_DIR}/app.db`. */
export function databasePath(): string {
	return path.resolve(process.cwd(), DATA_DIR, 'app.db');
}

/**
 * Migration SQL is read from disk at runtime, resolved against process.cwd()
 * (default `./drizzle`). In production run `node build` from the directory that
 * contains both `build/` and `drizzle/`, or set MIGRATIONS_DIR.
 */
export function migrationsPath(): string {
	return path.resolve(process.cwd(), MIGRATIONS_DIR);
}

/** Opens (once) and returns the database connection. */
export function getDb(): DB {
	if (!instance) {
		const file = databasePath();
		mkdirSync(path.dirname(file), { recursive: true });
		sqlite = new Database(file);
		sqlite.pragma('journal_mode = WAL');
		sqlite.pragma('foreign_keys = ON');
		sqlite.pragma('busy_timeout = 5000');
		instance = drizzle(sqlite, { schema });
	}
	return instance;
}

/**
 * Applies pending migrations. Called from the server `init` hook.
 *
 * Foreign keys are switched off while migrating: drizzle-kit rebuilds tables for some ALTERs
 * (create __new_x, copy, DROP x), and the PRAGMA it emits is a no-op inside the migrator's
 * transaction, so with FKs on a DROP would cascade-delete rows in child tables.
 */
export function runMigrations(): void {
	const db = getDb();
	const client = sqlite!;
	client.pragma('foreign_keys = OFF');
	try {
		migrate(db, { migrationsFolder: migrationsPath() });
		const violations = client.pragma('foreign_key_check') as unknown[];
		if (violations.length > 0) {
			throw new Error(`Migration left ${violations.length} foreign key violation(s)`);
		}
	} finally {
		client.pragma('foreign_keys = ON');
	}
}

export { schema };
