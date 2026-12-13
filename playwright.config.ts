import { defineConfig, devices } from '@playwright/test';

const CI = process.env.CI === 'true' || false;
const PORT = 4173;

const config = defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	// Specs share one database and campaign (active scene, sign-up mode, active campaign), so they
	// must not run in parallel.
	workers: 1,
	reporter: [['html', {}], ['list']],
	use: {
		baseURL: `http://localhost:${PORT}`,
		// Stops the endless background animation: under blurred glass panels it keeps the CPU busy
		// repainting, and CI runners have no GPU. tokens.css zeroes CSS animations under reduced motion.
		reducedMotion: 'reduce',
		trace: 'on-first-retry',
		screenshot: 'only-on-failure'
	},
	// Runs the real production build against a throw-away data directory.
	webServer: {
		command:
			"node -e \"require('fs').rmSync('.e2e-data',{recursive:true,force:true})\" && npm run build && node build",
		port: PORT,
		timeout: 180_000,
		reuseExistingServer: false,
		env: { PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: '.e2e-data' }
	},
	projects: [
		// Creates the GM account once on the fresh database.
		// No retries: a retry would find the GM account already created.
		{
			name: 'setup',
			testMatch: /setup\.e2e\.ts/,
			retries: 0,
			use: { ...devices['Desktop Chrome'] }
		},
		{
			name: 'phone',
			testIgnore: /setup\.e2e\.ts/,
			dependencies: ['setup'],
			use: { ...devices['Pixel 7'] }
		},
		{
			name: 'tablet',
			testIgnore: /setup\.e2e\.ts/,
			dependencies: ['setup'],
			// iPad emulation on Chromium so only one browser needs to be installed.
			use: { ...devices['iPad (gen 7)'], browserName: 'chromium' }
		},
		{
			name: 'laptop',
			testIgnore: /setup\.e2e\.ts/,
			dependencies: ['setup'],
			use: { ...devices['Desktop Chrome'] }
		}
	]
});

if (CI) {
	if (Array.isArray(config.reporter)) {
		config.reporter.push(['github']);
	}
}

export default config;
