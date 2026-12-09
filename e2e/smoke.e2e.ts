import { expect, test } from '@playwright/test';
import { GM } from './fixtures';

test('GM can log in and navigate the app shell', async ({ page }) => {
	await page.goto('/character');
	await expect(page).toHaveURL(/\/login$/);

	await page.getByLabel('Username').fill(GM.username);
	await page.getByLabel('Password').fill(GM.password);
	await page.getByRole('button', { name: 'Log in' }).click();
	await expect(page).toHaveURL(/\/admin$/);

	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	await expect(nav).toBeVisible();
	await nav.getByRole('link', { name: 'Character' }).click();
	await expect(page).toHaveURL(/\/character$/);
	await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
});

test('a player can sign up and is kept out of admin', async ({ page }, testInfo) => {
	// Unique per project and retry, since all projects share one database.
	const username = `p-${testInfo.project.name}-${testInfo.retry}`;
	await page.goto('/signup');
	await page.getByLabel('Username').fill(username);
	await page.getByLabel('Password', { exact: true }).fill('secret-123');
	await page.getByLabel('Confirm password').fill('secret-123');
	await page.getByRole('button', { name: 'Sign up' }).click();
	await expect(page).toHaveURL(/\/character$/);

	const response = await page.goto('/admin');
	expect(response?.status()).toBe(403);

	await page.goto('/logout');
	await page.getByRole('button', { name: 'Log out' }).click();
	await expect(page).toHaveURL(/\/login$/);
});
