import { expect, test } from '@playwright/test';
import {
	createCharacter,
	createTvAccount,
	joinAsCharacter,
	logIn,
	logInAsGm,
	openDesktop,
	readInviteCode
} from './fixtures';

// 1x1 transparent PNG.
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
	'base64'
);

test('GM uploads a background, sets a scene, and the table and TV follow live', async ({
	browser
}, testInfo) => {
	// Scenes and the TV account are campaign-wide, so run this once, not per device size.
	test.skip(testInfo.project.name !== 'laptop');
	const suffix = `${testInfo.retry}`;
	const tvName = `tv${suffix}`;
	const name = `Scenic ${suffix}`;

	const { context: gmContext, page: gm } = await openDesktop(browser);
	const { context: playerContext, page: player } = await openDesktop(browser);
	const tvContext = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
	const board = await tvContext.newPage();

	await test.step('the GM uploads a background', async () => {
		await logInAsGm(gm);
		await gm.goto('/uploads');
		const backgrounds = gm.getByRole('region', { name: 'Scene backgrounds' });
		await backgrounds
			.locator('input[type=file]')
			.setInputFiles({ name: 'tavern.png', mimeType: 'image/png', buffer: PNG });
		await expect(backgrounds.getByText('Uploaded', { exact: true })).toBeVisible();
		await expect(backgrounds.locator('li img').first()).toBeVisible();

		// The shared upload endpoint refuses portraits (they belong to a character sheet).
		const refused = await gm.request.post('/api/upload', {
			multipart: {
				category: 'portraits',
				file: { name: 'a.png', mimeType: 'image/png', buffer: PNG }
			}
		});
		expect(refused.status()).toBe(403);
	});

	await test.step('the GM creates two scenes and puts the first on screen', async () => {
		await gm.goto('/admin/scenes');
		const create = async (title: string, description: string) => {
			await gm.getByRole('button', { name: 'New scene', exact: true }).click();
			const dialog = gm.getByRole('dialog', { name: 'New scene' });
			await dialog.getByLabel('Title').fill(title);
			await dialog.getByLabel('Flavour text').fill(description);
			await dialog.getByLabel('Background').selectOption({ index: 1 });
			await dialog.getByRole('button', { name: 'Create scene' }).click();
			await expect(dialog).toBeHidden();
			await expect(gm.getByRole('row', { name: title })).toBeVisible();
		};
		await create(`Tavern ${suffix}`, 'Smoke and laughter.');
		await create(`Dungeon ${suffix}`, 'Dripping stone.');
		await gm.getByRole('button', { name: `Show Tavern ${suffix} on screen` }).click();
		await expect(
			gm.getByRole('row', { name: `Tavern ${suffix}` }).getByText('On screen')
		).toBeVisible();
	});

	await test.step('a player joins and sees the scene', async () => {
		await joinAsCharacter(player, await readInviteCode(browser), name, 'secret-123');
		await createCharacter(player);
		await player.goto('/scene');
		await expect(player.getByRole('heading', { name: `Tavern ${suffix}` })).toBeVisible();
		await expect(player.getByText('Smoke and laughter.')).toBeVisible();
	});

	await test.step('the TV account sees the party board and the scene, and cannot wander off', async () => {
		await createTvAccount(gm, tvName, 'screen-pass-1');
		await logIn(board, tvName, 'screen-pass-1');
		await expect(board).toHaveURL(/\/display$/);
		await expect(board.getByRole('heading', { name: `Tavern ${suffix}` })).toBeVisible();
		await expect(board.getByText(name)).toBeVisible();
		// The TV may not wander off to other pages.
		await board.goto('/character');
		await expect(board).toHaveURL(/\/display$/);
	});

	await test.step('changing the scene updates the TV and the player without a reload', async () => {
		await gm.goto('/admin/scenes');
		await gm.getByRole('button', { name: `Show Dungeon ${suffix} on screen` }).click();
		await expect(board.getByRole('heading', { name: `Dungeon ${suffix}` })).toBeVisible();
		await expect(player.getByRole('heading', { name: `Dungeon ${suffix}` })).toBeVisible();
	});

	await Promise.all([gmContext.close(), playerContext.close(), tvContext.close()]);
});
