import { expect, test, type Page } from '@playwright/test';
import { CAMPAIGN, GM } from './fixtures';

// Runs once, serially, before the device projects. Tests that change the active campaign
// live here so they cannot race with the parallel device projects sharing the database.

async function logInAsGm(page: Page) {
	await page.goto('/login');
	await page.getByLabel('Username').fill(GM.username);
	await page.getByLabel('Password').fill(GM.password);
	await page.getByRole('button', { name: 'Log in' }).click();
	await expect(page).toHaveURL(/\/admin$/);
}

test('first run redirects to /setup and creates the GM account and campaign', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/setup$/);

	await page.getByLabel('Username').fill(GM.username);
	await page.getByLabel('Password', { exact: true }).fill(GM.password);
	await page.getByLabel('Confirm password').fill(GM.password);
	await page.getByLabel('Campaign name').fill(CAMPAIGN.name);
	await page.getByLabel('Rule system').selectOption({ label: CAMPAIGN.template });
	await page.getByRole('button', { name: 'Begin campaign' }).click();

	await expect(page).toHaveURL(/\/admin$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Admin');
	const active = page.getByRole('region', { name: 'Active campaign' });
	await expect(active).toContainText(CAMPAIGN.name);
	await expect(active).toContainText(CAMPAIGN.template);

	// Setup is closed once a user exists.
	await page.goto('/setup');
	await expect(page).toHaveURL(/\/admin$/);
});

test('GM can regenerate the invite code and switch campaigns', async ({ page }) => {
	await logInAsGm(page);
	const active = page.getByRole('region', { name: 'Active campaign' });
	const code = active.getByRole('status', { name: 'Invite code' });

	const before = await code.textContent();
	expect(before).toMatch(/^[2-9A-Z]{3}-[2-9A-Z]{3}$/);
	await active.getByRole('button', { name: 'New code' }).click();
	await expect(code).not.toHaveText(before!);

	// Create a second campaign and make it active.
	const create = page.getByRole('region', { name: 'New campaign' });
	await create.getByLabel('Campaign name').fill('Side Quest');
	await create.getByLabel('Rule system').selectOption({ label: 'D&D 5e' });
	await create.getByLabel('Make this the active campaign').check();
	await create.getByRole('button', { name: 'Create campaign' }).click();
	await expect(active).toContainText('Side Quest');
	await expect(active).toContainText('D&D 5e');

	// Switch back to the original campaign.
	await page
		.getByRole('region', { name: 'Campaigns' })
		.getByRole('button', { name: `Activate ${CAMPAIGN.name}` })
		.click();
	await expect(active).toContainText(CAMPAIGN.name);
});
