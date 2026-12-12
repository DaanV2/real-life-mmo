import { expect, test } from '@playwright/test';
import {
	createCharacter,
	joinAsCharacter,
	logInAsGm,
	openDesktop,
	readInviteCode
} from './fixtures';

test('players make items, keep a multi-coin purse and add their own status effects', async ({
	browser
}, testInfo) => {
	// Everything here is campaign-wide, so run it once, not per device size.
	test.skip(testInfo.project.name !== 'laptop');
	const tag = `${testInfo.retry}`;
	const name = `Self Alice ${tag}`;
	const item = `Moon Lute ${tag}`;
	const coin = `Moonstone ${tag}`;
	const effect = `Inspired ${tag}`;
	const code = await readInviteCode(browser);

	const { context: gmContext, page: gm } = await openDesktop(browser);
	const { context, page } = await openDesktop(browser);

	await test.step('the GM adds a second kind of coin to the campaign', async () => {
		await logInAsGm(gm);
		await gm.goto('/admin/currencies');
		await gm.getByRole('button', { name: 'New coin', exact: true }).click();
		const newCoin = gm.getByRole('dialog', { name: 'New coin' });
		await newCoin.getByLabel('Name').fill(coin);
		await newCoin.getByLabel('Short label (optional)').fill('ms');
		await newCoin.getByRole('button', { name: 'Add coin' }).click();
		await expect(newCoin).toBeHidden();
		await expect(gm.getByLabel(`Edit ${coin}`)).toBeVisible();
	});

	await test.step('a player joins and creates a character', async () => {
		await joinAsCharacter(page, code, name, 'secret-123');
		await createCharacter(page);
	});

	await test.step('a new item lands in the library and the backpack, and its maker can edit it', async () => {
		await page.goto('/inventory');
		await page.getByRole('button', { name: 'Make a new item' }).click();
		const add = page.getByRole('dialog', { name: 'Make a new item' });
		await add.getByLabel('Item name').fill(item);
		await add.getByLabel('Quantity').fill('2');
		await add.getByRole('button', { name: 'Create and add' }).click();
		const slot = page.getByRole('button', { name: item });
		await expect(slot).toBeVisible();
		await slot.click();
		await expect(page.getByRole('button', { name: 'Edit this item' })).toBeVisible();
	});

	await test.step('the stack is set to 5, then the item is put away entirely', async () => {
		await page.getByLabel('How many').fill('5');
		await page.getByRole('button', { name: 'Update', exact: true }).click();
		await expect(page.getByText('Owned: 5')).toBeVisible();
		await page.getByLabel('How many').fill('0');
		await page.getByRole('button', { name: 'Update', exact: true }).click();
		await expect(page.getByRole('button', { name: item })).toHaveCount(0);
	});

	await test.step('the purse lists every coin of the campaign and keeps the amount', async () => {
		const purse = page.getByRole('region', { name: 'Purse' });
		await purse.getByLabel(`${coin} amount`).fill('7');
		await purse
			.locator('form', { has: page.getByLabel(`${coin} amount`) })
			.getByRole('button', { name: 'Set' })
			.click();
		await page.reload();
		await expect(purse.getByLabel(`${coin} amount`)).toHaveValue('7');
	});

	await test.step('the player puts a status effect on themselves and takes it off again', async () => {
		await page.goto('/character');
		await page.getByText('Add a status effect').click();
		await page.getByLabel('Effect name').fill(effect);
		await page.getByRole('button', { name: 'Apply effect' }).click();
		await expect(page.getByRole('button', { name: `Effect: ${effect}` })).toBeVisible();
		await page.getByRole('button', { name: `Remove ${effect}` }).click();
		await expect(page.getByRole('button', { name: `Effect: ${effect}` })).toHaveCount(0);
	});

	// The original test never closed these; do it so nothing leaks.
	await Promise.all([gmContext.close(), context.close()]);
});
