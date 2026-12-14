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
	'admin/data',
	'admin/minigames',
	'admin/scenes',
	'admin/templates',
	'admin/scenes/new',
	'admin/tv',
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
	test('player item dialog', async ({ page }, testInfo) => {
		await page.goto('/inventory');
		await page.getByRole('button', { name: 'Make a new item' }).click();
		await expect(page.getByRole('dialog')).toBeVisible();
		await page.waitForTimeout(300);
		await page.screenshot({
			path: `screenshots/${testInfo.project.name}/player-item-new.png`
		});
	});
	test('player minigame', async ({ page }, testInfo) => {
		await page.goto('/character');
		await page.getByRole('link', { name: 'Play' }).click();
		await page.waitForURL(/\/minigames\//);
		const url = new URL(page.url()).pathname;
		await capture(page, testInfo.project.name, 'player-minigame', url);
		await page.getByRole('button', { name: 'Start' }).click();
		await page.waitForTimeout(400);
		await page.screenshot({
			path: `screenshots/${testInfo.project.name}/player-minigame-play.png`
		});
	});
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
			await capture(page, testInfo.project.name, `gm-${route.replaceAll('/', '-')}`, `/${route}`);
		});
	}
	test('gm scene edit', async ({ page }, testInfo) => {
		await page.goto('/admin/scenes');
		await page.getByRole('link', { name: 'Edit The Moonlit Harbour' }).click();
		await page.waitForURL(/\/admin\/scenes\/(?!new$)[^/]+$/);
		const path = new URL(page.url()).pathname;
		await capture(page, testInfo.project.name, 'gm-scene-edit', path);
	});
	test('gm item dialogs', async ({ page }, testInfo) => {
		await page.goto('/admin/items');
		const dir = `screenshots/${testInfo.project.name}`;
		for (const [name, button] of [
			['new', /^New item$/],
			['edit', /^Edit /]
		] as const) {
			await page.getByRole('button', { name: button }).first().click();
			await expect(page.getByRole('dialog')).toBeVisible();
			await page.waitForTimeout(300);
			await page.screenshot({ path: `${dir}/gm-item-${name}.png` });
			await page.keyboard.press('Escape');
		}
	});
	test('gm chat with a player', async ({ page }, testInfo) => {
		await page.goto('/chat');
		await page
			.getByRole('link', { name: new RegExp(PLAYERS[0].name) })
			.first()
			.click();
		await page.waitForURL(/\/chat\//);
		await capture(page, testInfo.project.name, 'gm-chat-player', new URL(page.url()).pathname);
	});
	test('gm character sheet and inventory', async ({ page }, testInfo) => {
		await page.goto('/admin');
		await page.getByRole('link', { name: `Edit ${PLAYERS[1].name}` }).click();
		await page.waitForURL(/\/admin\/characters\//);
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
