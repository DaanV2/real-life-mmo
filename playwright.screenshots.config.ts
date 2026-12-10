import { defineConfig, devices, type Project } from '@playwright/test';

// Design review harness (`npm run screenshots`): builds the app, seeds a demo campaign through the
// real UI, then walks the main pages on every device in light and dark, saving PNGs to
// ./screenshots/<device>-<theme>/ and failing on sideways overflow. Separate from the e2e suite.
const PORT = 4175;
export const DATA_DIR = '.screenshots-data';

const DEVICES: Record<string, Parameters<typeof defineConfig>[0]['use']> = {
	'phone-small': { ...devices['iPhone SE'], browserName: 'chromium' },
	'phone-portrait': { ...devices['Pixel 7'] },
	'phone-landscape': { ...devices['Pixel 7 landscape'] },
	'tablet-portrait': { ...devices['iPad (gen 7)'], browserName: 'chromium' },
	'tablet-landscape': { ...devices['iPad (gen 7) landscape'], browserName: 'chromium' },
	laptop: { viewport: { width: 1280, height: 720 } },
	desktop: { viewport: { width: 1920, height: 1080 } },
	'tv-1080p': { viewport: { width: 1920, height: 1080 } },
	'tv-4k': { viewport: { width: 3840, height: 2160 } }
};

const projects: Project[] = [
	{ name: 'seed', testMatch: /seed\.shots\.ts/, retries: 0, use: { ...devices['Desktop Chrome'] } }
];
for (const [device, use] of Object.entries(DEVICES)) {
	for (const colorScheme of ['light', 'dark'] as const) {
		projects.push({
			name: `${device}-${colorScheme}`,
			testMatch: /shoot\.shots\.ts/,
			dependencies: ['seed'],
			use: { ...use, colorScheme },
			// The TV board is photographed on the TV sizes only; everything else on the rest.
			...(device.startsWith('tv-') ? { grep: /tv party board/ } : { grepInvert: /tv party board/ })
		});
	}
}

export default defineConfig({
	expect: {
		timeout: 5_000,
	},
	testDir: 'e2e-screens',
	workers: 4,
	retries: 0,
	timeout: 180_000,
	reporter: [['list']],
	use: { baseURL: `http://localhost:${PORT}` },
	webServer: {
		command: `node -e "require('fs').rmSync('${DATA_DIR}',{recursive:true,force:true})" && npm run build && node build`,
		port: PORT,
		timeout: 180_000,
		reuseExistingServer: false,
		env: { PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR }
	},
	projects
});
