import { defineConfig } from 'drizzle-kit';

const dataDir = process.env.DATA_DIR || './data';

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	// Migration SQL lives in ./drizzle and is applied automatically on server start.
	out: './drizzle',
	dialect: 'sqlite',
	dbCredentials: { url: `${dataDir}/app.db` },
	verbose: true,
	strict: true
});
