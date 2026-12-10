import { expect, test } from '@playwright/test';
import {
	createCharacter,
	expectNoHorizontalScroll,
	joinAsCharacter,
	logInAsGm,
	readInviteCode
} from './fixtures';

test('GM can log in and navigate the app shell', async ({ page }) => {
	await page.goto('/character');
	await expect(page).toHaveURL(/\/login$/);
	await logInAsGm(page);

	// Phones show a tab bar plus "More"; tablets and laptops a side nav with everything.
	const more = page.getByRole('button', { name: 'More' });
	const phone = await more.isVisible();
	if (phone) {
		await more.click();
		await expect(more).toHaveAttribute('aria-expanded', 'true');
	}
	// The GM has no character pages in the nav; Uploads sits under More on a phone.
	await expect(page.getByRole('link', { name: 'Character', exact: true })).toHaveCount(0);
	await page.getByRole('link', { name: 'Uploads', exact: true }).click();
	await expect(page).toHaveURL(/\/uploads$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Uploads');
	// The More sheet closes after navigating.
	if (phone) await expect(more).toHaveAttribute('aria-expanded', 'false');
	await expectNoHorizontalScroll(page);
});

test('the theme toggle switches and remembers light and dark', async ({ page }) => {
	await logInAsGm(page);
	const more = page.getByRole('button', { name: 'More' });
	if (await more.isVisible()) await more.click();

	const toggle = page.getByRole('button', { name: /^Theme: / });
	await expect(toggle).toHaveAccessibleName(/Device theme/);
	await toggle.click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await toggle.click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

	// Rendered by the server on the next load, so there is no flash of the other theme.
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('sound effects are off by default and the choice is remembered on this device', async ({
	page
}) => {
	await logInAsGm(page);
	const more = page.getByRole('button', { name: 'More' });
	const open = async () => {
		if (await more.isVisible()) await more.click();
	};

	await open();
	await expect(page.getByRole('button', { name: 'Sound effects: off' })).toBeVisible();
	await page.getByRole('button', { name: 'Sound effects: off' }).click();
	await expect(page.getByRole('button', { name: 'Sound effects: on' })).toBeVisible();

	await page.reload();
	await open();
	await expect(page.getByRole('button', { name: 'Sound effects: on' })).toBeVisible();
});

test('a player joins with the invite code and is kept out of admin', async ({
	page,
	browser
}, testInfo) => {
	// Unique per project and retry, since all projects share one database.
	const name = `Hero ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;

	await test.step('the player joins with the invite code and creates a character', async () => {
		await joinAsCharacter(page, await readInviteCode(browser), name, 'secret-123');
		await createCharacter(page);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	});

	await test.step('admin is closed to players', async () => {
		const response = await page.goto('/admin');
		expect(response?.status()).toBe(403);
	});

	await test.step('the player logs out', async () => {
		await page.goto('/logout');
		await page.getByRole('button', { name: 'Log out' }).click();
		await expect(page).toHaveURL(/\/login$/);
	});
});

test('sign-up rejects a wrong invite code and a taken name', async ({
	page,
	browser
}, testInfo) => {
	const name = `Twin ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const code = await readInviteCode(browser);

	await test.step('a wrong invite code is rejected', async () => {
		await joinAsCharacter(page, 'ZZZ-ZZZ', name, 'secret-123');
		await expect(page.getByRole('alert')).toHaveText(/invite code is not valid/);
	});

	await test.step('the right code creates the character', async () => {
		await joinAsCharacter(page, code, name, 'secret-123');
		await expect(page).toHaveURL(/\/create$/);
	});

	await test.step('the same name with different capitals and spacing is taken', async () => {
		await page.context().clearCookies();
		await joinAsCharacter(page, code, `  ${name.toUpperCase()} `, 'secret-123');
		await expect(page.getByRole('alert')).toHaveText(/already taken/);
	});
});
