import { mkdirSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { DATA_DIR, MIGRATIONS_DIR } from '$app/env/private';
import * as schema from './schema';

export type DB = BetterSQLite3Database<typeof schema>;

let instance: DB | undefined;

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
		const client = new Database(file);
		client.pragma('journal_mode = WAL');
		client.pragma('foreign_keys = ON');
		client.pragma('busy_timeout = 5000');
		instance = drizzle(client, { schema });
	}
	return instance;
}

/** Applies pending migrations. Called from the server `init` hook. */
export function runMigrations(): void {
	migrate(getDb(), { migrationsFolder: migrationsPath() });
}

export { schema };
