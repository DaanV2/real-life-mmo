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
	await test.step('the first visit redirects to /setup', async () => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/setup$/);
	});

	await test.step('the GM account and campaign are created', async () => {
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
	});

	await test.step('setup is closed once a user exists', async () => {
		await page.goto('/setup');
		await expect(page).toHaveURL(/\/admin$/);
	});
});

test('GM can regenerate the invite code and switch campaigns', async ({ page }) => {
	await logInAsGm(page);
	const active = page.getByRole('region', { name: 'Active campaign' });
	const code = active.getByRole('status', { name: 'Invite code' });

	await test.step('a new invite code is generated', async () => {
		const before = await code.textContent();
		expect(before).toMatch(/^[2-9A-Z]{3}-[2-9A-Z]{3}$/);
		await active.getByRole('button', { name: 'New code' }).click();
		await expect(code).not.toHaveText(before!);
	});

	await test.step('a second campaign is created and made active', async () => {
		await page.getByRole('button', { name: 'New campaign', exact: true }).click();
		const create = page.getByRole('dialog', { name: 'New campaign' });
		await create.getByLabel('Campaign name').fill('Side Quest');
		await create.getByLabel('Rule system').selectOption({ label: 'D&D 5e' });
		await create.getByLabel('Make this the active campaign').check();
		await create.getByRole('button', { name: 'Create campaign' }).click();
		await expect(active).toContainText('Side Quest');
		await expect(active).toContainText('D&D 5e');
	});

	await test.step('the original campaign is switched back on', async () => {
		await page
			.getByRole('region', { name: 'Campaigns' })
			.getByRole('button', { name: `Activate ${CAMPAIGN.name}` })
			.click();
		await expect(active).toContainText(CAMPAIGN.name);
	});
});

test('switching campaigns signs out the other campaign’s players', async ({ page, browser }) => {
	const hero = { name: 'Aria Dawnseeker', password: 'ember-blade-7' };
	const gmContext = await browser.newContext();
	const gm = await gmContext.newPage();
	const campaigns = gm.getByRole('region', { name: 'Campaigns' });
	const active = gm.getByRole('region', { name: 'Active campaign' });

	await test.step('a player joins and the GM switches to another campaign', async () => {
		await joinAsCharacter(page, await readInviteCode(browser), hero.name, hero.password);
		await createCharacter(page);

		await logInAsGm(gm);
		await campaigns.getByRole('button', { name: 'Activate Side Quest' }).click();
		await expect(active).toContainText('Side Quest');
	});

	await test.step("the player's session no longer works and cannot log in to the other campaign", async () => {
		await page.reload();
		await expect(page).toHaveURL(/\/login$/);
		await logIn(page, hero.name, hero.password);
		await expect(page.getByRole('alert')).toHaveText(/Wrong name or password/);
	});

	await test.step('back in its own campaign the player logs in again, name case-insensitive', async () => {
		await campaigns.getByRole('button', { name: `Activate ${CAMPAIGN.name}` }).click();
		await expect(active).toContainText(CAMPAIGN.name);
		await gmContext.close();

		await logIn(page, hero.name.toLowerCase(), hero.password);
		await expect(page).toHaveURL(/\/character$/);
	});
});
