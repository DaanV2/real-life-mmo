import { expect, test } from '@playwright/test';
import {
	createCharacter,
	giveItem,
	joinAsCharacter,
	logInAsGm,
	openDesktop,
	readInviteCode
} from './fixtures';

test('GM gives an item and two players trade it', async ({ page, browser }, testInfo) => {
	const tag = `${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const alice = `Alice ${tag}`;
	const bob = `Bob ${tag}`;
	const item = `Moon Blade ${tag}`;
	const code = await readInviteCode(browser);

	const bobContext = await browser.newContext();
	const bobPage = await bobContext.newPage();
	const { context: gmContext, page: gm } = await openDesktop(browser);

	await test.step("Alice and Bob join and create characters; Alice's backpack is empty", async () => {
		await joinAsCharacter(page, code, alice, 'secret-123');
		await createCharacter(page);
		await joinAsCharacter(bobPage, code, bob, 'secret-123');
		await createCharacter(bobPage);

		await page.goto('/inventory');
		await expect(page.getByText('Your backpack is empty.')).toBeVisible();
	});

	await test.step('the GM adds the item to the library and gives it to Alice', async () => {
		await logInAsGm(gm);
		await gm.goto('/admin/items');
		await gm.getByLabel('Item name').fill(item);
		await gm.getByRole('button', { name: 'Add item' }).click();
		await expect(gm.getByLabel(`Edit ${item}`)).toBeVisible();
		await giveItem(gm, alice, item);
	});

	await test.step("the grant shows up live in Alice's open inventory", async () => {
		await expect(page.getByRole('button', { name: item })).toBeVisible();
		await page.getByRole('button', { name: item }).click();
		await expect(page.getByRole('heading', { name: item })).toBeVisible();
	});

	await test.step('Alice opens a trade and Bob sees it appear without reloading', async () => {
		await bobPage.goto('/trade');
		await page.goto('/trade');
		await page.getByRole('button', { name: `Trade with ${bob}` }).click();
		await expect(page.getByRole('heading', { name: `Trade with ${bob}` })).toBeVisible();
		await expect(bobPage.getByRole('heading', { name: `Trade with ${alice}` })).toBeVisible();
	});

	await test.step('Alice offers the item', async () => {
		await page.getByLabel(`How many of ${item} to offer`).fill('1');
		await page
			.getByRole('listitem')
			.filter({ hasText: item })
			.getByRole('button', { name: 'Offer' })
			.click();
		await expect(bobPage.getByRole('button', { name: item })).toBeVisible();
	});

	await test.step('both lock their offers and accept the trade', async () => {
		await page.getByRole('button', { name: 'Lock my offer' }).click();
		await bobPage.getByRole('button', { name: 'Lock my offer' }).click();
		await page.getByRole('button', { name: 'Accept trade' }).click();
		await expect(bobPage.getByTestId('their-status')).toHaveText('Accepted');
		await bobPage.getByRole('button', { name: 'Accept trade' }).click();
	});

	await test.step("the item moves from Alice's backpack to Bob's", async () => {
		await expect(page.getByText(`Trade with ${bob} completed.`)).toBeVisible();
		await bobPage.goto('/inventory');
		await expect(bobPage.getByRole('button', { name: item })).toBeVisible();
		await page.goto('/inventory');
		await expect(page.getByText('Your backpack is empty.')).toBeVisible();
	});

	await bobContext.close();
	await gmContext.close();
});
