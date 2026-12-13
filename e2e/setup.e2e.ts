import { expect, test } from '@playwright/test';
import {
	CAMPAIGN,
	GM,
	createCharacter,
	joinAsCharacter,
	logIn,
	logInAsGm,
	readInviteCode
} from './fixtures';

// Runs once, serially, before the device projects. Tests that change the active campaign
// live here so they cannot race with the parallel device projects sharing the database.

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
	await page.getByRole('dialog').getByRole('button', { name: 'New code' }).click();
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

test('switching campaigns signs out the other campaign’s players', async ({ page, browser }) => {
	const hero = { name: 'Aria Dawnseeker', password: 'ember-blade-7' };
	await joinAsCharacter(page, await readInviteCode(browser), hero.name, hero.password);
	await createCharacter(page);

	const gmContext = await browser.newContext();
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	const campaigns = gm.getByRole('region', { name: 'Campaigns' });
	const active = gm.getByRole('region', { name: 'Active campaign' });

	await campaigns.getByRole('button', { name: 'Activate Side Quest' }).click();
	await expect(active).toContainText('Side Quest');

	// The player's session no longer works, and the character can't log in to the other campaign.
	await page.reload();
	await expect(page).toHaveURL(/\/login$/);
	await logIn(page, hero.name, hero.password);
	await expect(page.getByRole('alert')).toHaveText(/Wrong name or password/);

	await campaigns.getByRole('button', { name: `Activate ${CAMPAIGN.name}` }).click();
	await expect(active).toContainText(CAMPAIGN.name);
	await gmContext.close();

	// Back in its campaign; the login name is case-insensitive.
	await logIn(page, hero.name.toLowerCase(), hero.password);
	await expect(page).toHaveURL(/\/character$/);
});
