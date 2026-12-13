import { defineConfig, devices } from '@playwright/test';
import screenshots from './playwright.screenshots.config';

// README demo (`npm run demo`): reuses the screenshot harness's server and demo-table seed, then
// photographs a curated tour into docs/images/demo/ and stitches it into an animated PNG reel.
// The server reports a made-up LAN address (e2e-screens/fake-lan.mjs) so no real one is committed.
const server = Array.isArray(screenshots.webServer)
	? screenshots.webServer[0]
	: screenshots.webServer!;

export default defineConfig({
	...screenshots,
	workers: 1,
	webServer: {
		...server,
		env: { ...server.env, NODE_OPTIONS: '--import ./e2e-screens/fake-lan.mjs' }
	},
	projects: [
		...screenshots.projects!.filter((p) => p.name === 'seed'),
		{
			name: 'demo',
			testMatch: /demo\.shots\.ts/,
			dependencies: ['seed'],
			use: { ...devices['Desktop Chrome'] }
		}
	]
});
