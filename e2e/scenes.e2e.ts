import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logIn, logInAsGm, readInviteCode } from './fixtures';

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

	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);

	// Upload a background.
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

	// Create two scenes on the edit page; the preview follows the form, and one goes straight to the TV.
	const create = async (title: string, description: string, show: boolean) => {
		await gm.goto('/admin/scenes/new');
		const panel = gm.getByRole('region', { name: 'New scene' });
		const preview = gm.getByRole('img', { name: 'Preview' });
		await panel.getByLabel('Title').fill(title);
		await panel.getByLabel('Flavour text').fill(description);
		await panel.getByLabel('Background').selectOption({ index: 1 });
		await expect(preview.getByText(title)).toBeVisible();
		await expect(preview.locator('img')).toBeVisible();
		await panel
			.getByRole('button', { name: show ? 'Create and show on TV' : 'Create scene' })
			.click();
		await expect(gm.getByRole('row', { name: new RegExp(title) })).toBeVisible();
	};
	await create(`Tavern ${suffix}`, 'Smoke and laughter.', true);
	await create(`Dungeon ${suffix}`, 'Dripping stone.', false);
	await expect(
		gm.getByRole('row', { name: new RegExp(`Tavern ${suffix}`) }).getByText('On screen')
	).toBeVisible();

	// A player sees the scene.
	const playerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const player = await playerContext.newPage();
	const name = `Scenic ${suffix}`;
	await joinAsCharacter(player, await readInviteCode(browser), name, 'secret-123');
	await createCharacter(player);
	await player.goto('/scene');
	await expect(player.getByRole('heading', { name: `Tavern ${suffix}` })).toBeVisible();
	await expect(player.getByText('Smoke and laughter.')).toBeVisible();

	// The TV account sees the party board and follows scene changes without a reload.
	await gm.goto('/admin');
	const tv = gm.getByRole('region', { name: 'TV account' });
	await tv.getByLabel('Username').fill(tvName);
	await tv.getByLabel('Password', { exact: true }).fill('screen-pass-1');
	await tv.getByLabel('Confirm password').fill('screen-pass-1');
	await tv.getByRole('button', { name: 'Create TV account' }).click();
	await expect(tv.getByText('TV account created.')).toBeVisible();

	const tvContext = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
	const board = await tvContext.newPage();
	await logIn(board, tvName, 'screen-pass-1');
	await expect(board).toHaveURL(/\/display$/);
	await expect(board.getByRole('heading', { name: `Tavern ${suffix}` })).toBeVisible();
	await expect(board.getByText(name)).toBeVisible();
	// The TV may not wander off to other pages.
	await board.goto('/character');
	await expect(board).toHaveURL(/\/display$/);

	// The TV control page switches scenes.
	await gm.goto('/admin/tv');
	await gm.getByRole('button', { name: `Show Dungeon ${suffix} on screen` }).click();
	await expect(
		gm.getByRole('button', { name: `Show Dungeon ${suffix} on screen` })
	).toHaveAttribute('aria-pressed', 'true');
	await expect(board.getByRole('heading', { name: `Dungeon ${suffix}` })).toBeVisible();
	await expect(player.getByRole('heading', { name: `Dungeon ${suffix}` })).toBeVisible();
});
