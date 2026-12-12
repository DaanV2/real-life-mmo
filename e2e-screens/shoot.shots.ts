import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { PLAYERS, statePath } from './paths';

// One screenshot per page per device and theme (the project name is "<device>-<theme>"), saved to
// ./screenshots/<project>/<name>.png. Every page must also fit the viewport sideways.

const PLAYER_PAGES = [
	'character',
	'combat',
	'inventory',
	'trade',
	'chat',
	'scene',
	'initiative',
	'uploads'
];
const GM_PAGES = [
	'admin',
	'admin/currencies',
	'admin/items',
	'admin/trades',
	'admin/scenes',
	'admin/templates',
	'initiative',
	'chat',
	'uploads'
];

async function capture(
	page: import('@playwright/test').Page,
	project: string,
	name: string,
	url: string
) {
	await page.goto(url);
	// The event stream never idles, so wait for the page itself and a beat for entry animations.
	await expect(page.locator('main, h1').first()).toBeVisible();
	await page.waitForTimeout(900);
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	const dir = `screenshots/${project}`;
	mkdirSync(dir, { recursive: true });
	await page.screenshot({ path: `${dir}/${name}.png`, fullPage: !project.startsWith('tv-') });
	expect(overflow, `${url} is wider than the viewport`).toBeLessThanOrEqual(0);
}

test.describe('player', () => {
	test.use({ storageState: statePath('player') });
	for (const route of PLAYER_PAGES) {
		test(`player ${route}`, async ({ page }, testInfo) => {
			await capture(page, testInfo.project.name, `player-${route}`, `/${route}`);
		});
	}
});

test.describe('game master', () => {
	test.use({ storageState: statePath('gm') });
	for (const route of GM_PAGES) {
		test(`gm ${route}`, async ({ page }, testInfo) => {
			await capture(page, testInfo.project.name, `gm-${route.replace('/', '-')}`, `/${route}`);
		});
	}
	test('gm character sheet and inventory', async ({ page }, testInfo) => {
		await page.goto('/admin');
		await page.getByRole('link', { name: `Edit ${PLAYERS[1].name}` }).click();
		const base = new URL(page.url()).pathname;
		await capture(page, testInfo.project.name, 'gm-character-edit', base);
		await capture(page, testInfo.project.name, 'gm-character-inventory', `${base}/inventory`);
	});
});

test.describe('tv', () => {
	test.use({ storageState: statePath('tv') });
	test('party board', async ({ page }, testInfo) => {
		await capture(page, testInfo.project.name, 'tv-display', '/display');
	});
});

test.describe('modals', () => {
	test.use({ storageState: statePath('gm') });
	test('gm item editor', async ({ page }, testInfo) => {
		await page.goto('/admin/items');
		await page.getByLabel('Edit Moon Blade').click();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();
		await page.waitForTimeout(400);
		const dir = `screenshots/${testInfo.project.name}`;
		mkdirSync(dir, { recursive: true });
		await page.screenshot({ path: `${dir}/gm-item-modal.png` });
	});
});
