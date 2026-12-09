import { expect, test } from '@playwright/test';
import { GM } from './fixtures';

test('first run redirects to /setup and creates the GM account', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/setup$/);

	await page.getByLabel('Username').fill(GM.username);
	await page.getByLabel('Password', { exact: true }).fill(GM.password);
	await page.getByLabel('Confirm password').fill(GM.password);
	await page.getByRole('button', { name: 'Create GM account' }).click();

	await expect(page).toHaveURL(/\/admin$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Admin');

	// Setup is closed once a user exists.
	await page.goto('/setup');
	await expect(page).toHaveURL(/\/admin$/);
});
