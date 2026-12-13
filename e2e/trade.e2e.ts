import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

test('GM gives an item and two players trade it', async ({ page, browser }, testInfo) => {
	const tag = `${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const alice = `Alice ${tag}`;
	const bob = `Bob ${tag}`;
	const item = `Moon Blade ${tag}`;
	const code = await readInviteCode(browser);

	await joinAsCharacter(page, code, alice, 'secret-123');
	await createCharacter(page);
	const bobContext = await browser.newContext();
	const bobPage = await bobContext.newPage();
	await joinAsCharacter(bobPage, code, bob, 'secret-123');
	await createCharacter(bobPage);

	await page.goto('/inventory');
	await expect(page.getByText('Your backpack is empty.')).toBeVisible();

	// GM: add the item to the library and give it to Alice.
	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	await gm.goto('/admin/items');
	await gm.getByRole('button', { name: 'New item' }).click();
	await gm.getByLabel('Item name').fill(item);
	await gm.getByRole('button', { name: 'Add item' }).click();
	await expect(gm.getByRole('rowheader', { name: item })).toBeVisible();
	await gm.goto('/admin');
	await gm.getByRole('link', { name: `Edit ${alice}` }).click();
	await gm.getByRole('link', { name: `Inventory of ${alice}` }).click();
	await gm.locator('select[name="item_id"]').selectOption({ label: item });
	await gm.getByRole('button', { name: 'Give', exact: true }).click();

	// The grant shows up live in Alice's open inventory.
	await expect(page.getByRole('button', { name: item })).toBeVisible();
	await page.getByRole('button', { name: item }).click();
	await expect(page.getByRole('heading', { name: item })).toBeVisible();

	// Alice opens a trade; Bob sees it appear without reloading.
	await bobPage.goto('/trade');
	await page.goto('/trade');
	await page.getByRole('button', { name: `Trade with ${bob}` }).click();
	await expect(page.getByRole('heading', { name: `Trade with ${bob}` })).toBeVisible();
	await expect(bobPage.getByRole('heading', { name: `Trade with ${alice}` })).toBeVisible();

	await page.getByLabel(`How many of ${item} to offer`).fill('1');
	await page
		.getByRole('listitem')
		.filter({ hasText: item })
		.getByRole('button', { name: 'Offer' })
		.click();
	await expect(bobPage.getByRole('button', { name: item })).toBeVisible();

	await page.getByRole('button', { name: 'Lock my offer' }).click();
	await bobPage.getByRole('button', { name: 'Lock my offer' }).click();
	await page.getByRole('button', { name: 'Accept trade' }).click();
	await expect(bobPage.getByTestId('their-status')).toHaveText('Accepted');
	await bobPage.getByRole('button', { name: 'Accept trade' }).click();

	await expect(page.getByText(`Trade with ${bob} completed.`)).toBeVisible();
	await bobPage.goto('/inventory');
	await expect(bobPage.getByRole('button', { name: item })).toBeVisible();
	await page.goto('/inventory');
	await expect(page.getByText('Your backpack is empty.')).toBeVisible();

	await bobContext.close();
	await gmContext.close();
});
