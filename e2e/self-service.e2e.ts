import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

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

	// The GM adds a second kind of coin to the campaign.
	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	await gm.goto('/admin/currencies');
	await gm.getByRole('button', { name: 'New coin' }).click();
	const newCoin = gm.getByRole('dialog', { name: 'New coin' });
	await newCoin.getByLabel('Name').fill(coin);
	await newCoin.getByLabel('Short label (optional)').fill('ms');
	await newCoin.getByRole('button', { name: 'Add coin' }).click();
	await expect(gm.getByRole('rowheader', { name: coin })).toBeVisible();

	// Editing happens in a dialog: it stays open on an error and closes once saved.
	await gm.getByRole('button', { name: `Edit ${coin}` }).click();
	const edit = gm.getByRole('dialog', { name: `Edit ${coin}` });
	await edit.getByLabel('Name').fill('   ');
	await edit.getByRole('button', { name: 'Save' }).click();
	await expect(edit.getByRole('alert')).toBeVisible();
	await edit.getByLabel('Name').fill(coin);
	await edit.getByLabel('Short label (optional)').fill('moon');
	await edit.getByRole('button', { name: 'Save' }).click();
	await expect(edit).toBeHidden();
	await expect(gm.getByRole('row').filter({ hasText: coin })).toContainText('moon');

	const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const page = await context.newPage();
	await joinAsCharacter(page, code, name, 'secret-123');
	await createCharacter(page);

	// A new item lands in the library and the backpack; its maker can edit it.
	await page.goto('/inventory');
	const add = page.getByRole('region', { name: 'Add items' });
	await add.getByRole('button', { name: 'Make a new item' }).click();
	await add.getByLabel('Item name').fill(item);
	await add.getByRole('dialog').getByLabel('Quantity').fill('2');
	await add.getByRole('button', { name: 'Create and add' }).click();
	const slot = page.getByRole('button', { name: item });
	await expect(slot).toBeVisible();
	await slot.click();
	await expect(page.getByRole('heading', { name: 'Edit this item' })).toBeVisible();

	// Set the stack to 5, then put the item away entirely.
	await page.getByLabel('How many').fill('5');
	await page.getByRole('button', { name: 'Update', exact: true }).click();
	await expect(page.getByText('Owned: 5')).toBeVisible();
	await page.getByLabel('How many').fill('0');
	await page.getByRole('button', { name: 'Update', exact: true }).click();
	await expect(page.getByRole('button', { name: item })).toHaveCount(0);

	// The purse lists every coin of the campaign.
	const purse = page.getByRole('region', { name: 'Purse' });
	await purse.getByLabel(`${coin} amount`).fill('7');
	await purse
		.locator('form', { has: page.getByLabel(`${coin} amount`) })
		.getByRole('button', { name: 'Set' })
		.click();
	await page.reload();
	await expect(purse.getByLabel(`${coin} amount`)).toHaveValue('7');

	// Players put status effects on themselves and take them off again.
	await page.goto('/character');
	await page.getByText('Add a status effect').click();
	await page.getByLabel('Effect name').fill(effect);
	await page.getByRole('button', { name: 'Apply effect' }).click();
	await expect(page.getByRole('button', { name: `Effect: ${effect}` })).toBeVisible();
	await page.getByRole('button', { name: `Remove ${effect}` }).click();
	await expect(page.getByRole('button', { name: `Effect: ${effect}` })).toHaveCount(0);

	// Deleting an item they made asks first.
	const spare = `Spare ${item}`;
	await page.goto('/inventory');
	await add.getByRole('button', { name: 'Make a new item' }).click();
	await add.getByLabel('Item name').fill(spare);
	await add.getByRole('button', { name: 'Create and add' }).click();
	await page.getByRole('button', { name: spare }).click();
	await page.getByRole('button', { name: 'Delete item' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByRole('button', { name: spare })).toBeVisible();
	await page.getByRole('button', { name: 'Delete item' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(page.getByRole('button', { name: spare })).toHaveCount(0);
});
