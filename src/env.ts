import { defineEnvVars } from '@sveltejs/kit/env';
import { optionalString, positiveInt } from './lib/platform/env-parse';

// Server configuration, read when the app starts (not at build time).
// Import values from `$app/env/private` in server code.
// PORT and HOST are consumed by adapter-node itself; they are declared here for documentation
// and so the LAN URL logger can read them.
export const variables = defineEnvVars({
	PORT: {
		description: 'Port the server listens on (default 3000).',
		schema: positiveInt('PORT', 3000)
	},
	HOST: {
		description: 'Interface to bind to (default 0.0.0.0 = all interfaces).',
		schema: (value) => optionalString(value) ?? '0.0.0.0'
	},
	DATA_DIR: {
		description: 'Directory for the SQLite database and uploads (default ./data).',
		schema: (value) => optionalString(value) ?? './data'
	},
	ORIGIN: {
		description:
			'Optional public URL (e.g. http://192.168.1.20:3000). Not required for LAN use; see README.',
		schema: (value) => optionalString(value)
	},
	MAX_UPLOAD_MB: {
		description: 'Maximum upload size in megabytes (default 10).',
		schema: positiveInt('MAX_UPLOAD_MB', 10)
	},
	MIGRATIONS_DIR: {
		description: 'Directory with Drizzle migration SQL (default ./drizzle relative to the cwd).',
		schema: (value) => optionalString(value) ?? 'drizzle'
	}
});
