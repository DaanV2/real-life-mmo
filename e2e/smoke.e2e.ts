import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

test('GM can log in and navigate the app shell', async ({ page }) => {
	await page.goto('/character');
	await expect(page).toHaveURL(/\/login$/);
	await logInAsGm(page);

	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	await expect(nav).toBeVisible();
	await nav.getByRole('link', { name: 'Character' }).click();
	await expect(page).toHaveURL(/\/character$/);
	await expect(page.getByText('The Game Master has no character of their own')).toBeVisible();
});

test('a player joins with the invite code and is kept out of admin', async ({
	page,
	browser
}, testInfo) => {
	// Unique per project and retry, since all projects share one database.
	const name = `Hero ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	await joinAsCharacter(page, await readInviteCode(browser), name, 'secret-123');
	await createCharacter(page);
	await expect(page.getByRole('navigation', { name: 'Main navigation' })).toContainText(
		`Signed in as ${name}`
	);

	const response = await page.goto('/admin');
	expect(response?.status()).toBe(403);

	await page.goto('/logout');
	await page.getByRole('button', { name: 'Log out' }).click();
	await expect(page).toHaveURL(/\/login$/);
});

test('sign-up rejects a wrong invite code and a taken name', async ({
	page,
	browser
}, testInfo) => {
	const name = `Twin ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	await joinAsCharacter(page, 'ZZZ-ZZZ', name, 'secret-123');
	await expect(page.getByRole('alert')).toHaveText(/invite code is not valid/);

	const code = await readInviteCode(browser);
	await joinAsCharacter(page, code, name, 'secret-123');
	await expect(page).toHaveURL(/\/create$/);

	// Same name with different capitals and spacing is the same character.
	await page.context().clearCookies();
	await joinAsCharacter(page, code, `  ${name.toUpperCase()} `, 'secret-123');
	await expect(page.getByRole('alert')).toHaveText(/already taken/);
});
