import { test as base, expect, type Browser, type Page } from '@playwright/test';

export { expect };

/**
 * Playwright closes only the contexts behind its own `page` and `context` fixtures. Contexts a test
 * opens with `browser.newContext()` would stay open until the worker's browser closes, and each of
 * their pages keeps a live-update stream that reloads data on every server event. Dozens of them
 * pile up over a run and slow every later test, so close them when each test ends.
 */
export const test = base.extend<{ closeExtraContexts: void }>({
	closeExtraContexts: [
		async ({ browser }, use) => {
			const before = new Set(browser.contexts());
			await use();
			await Promise.all(
				browser
					.contexts()
					.filter((c) => !before.has(c))
					.map((c) => c.close())
			);
		},
		{ auto: true }
	]
});

export const GM = { username: 'gamemaster', password: 'dragon-hoard-42' };
export const CAMPAIGN = { name: 'The Lost Server', template: 'Daggerheart' };

export async function logIn(page: Page, name: string, password: string) {
	await page.goto('/login');
	await page.getByLabel('Name').fill(name);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Log in' }).click();
}

export async function logInAsGm(page: Page) {
	await logIn(page, GM.username, GM.password);
	await expect(page).toHaveURL(/\/admin$/);
}

/** Reads the active campaign's invite code from the admin page, in a separate GM session. */
export async function readInviteCode(browser: Browser): Promise<string> {
	const context = await browser.newContext();
	try {
		const page = await context.newPage();
		await logInAsGm(page);
		const code = await page
			.getByRole('region', { name: 'Active campaign' })
			.getByRole('status', { name: 'Invite code' })
			.textContent();
		return code!.trim();
	} finally {
		await context.close();
	}
}

/** Signs up a character through the TV QR link (/join?code=...). */
export async function joinAsCharacter(page: Page, code: string, name: string, password: string) {
	await page.goto(`/join?code=${code}`);
	await expect(page).toHaveURL(/\/signup\?code=/);
	await expect(page.getByLabel('Invite code')).toHaveValue(code.replace('-', ''));
	await page.getByLabel('Character name').fill(name);
	await page.getByLabel('Password', { exact: true }).fill(password);
	await page.getByLabel('Confirm password').fill(password);
	await page.getByRole('button', { name: 'Create character' }).click();
}

/**
 * Fails when the page scrolls sideways. On phones that makes the browser zoom out, and taps
 * then land on the wrong element.
 */
export async function expectNoHorizontalScroll(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow, 'page is wider than the viewport').toBeLessThanOrEqual(0);
}

/** Goes through the creation wizard with minimal answers (the e2e campaign is Daggerheart). */
export async function createCharacter(
	page: Page,
	species = 'Faun',
	className = 'Ranger',
	portrait?: Buffer
) {
	await expect(page).toHaveURL(/\/create$/);
	if (portrait) {
		await page
			.getByLabel('Choose image')
			.setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: portrait });
		await page.getByRole('button', { name: 'Use this portrait' }).click();
		await expect(page.getByRole('img', { name: 'Your portrait' })).toBeVisible();
		await page.getByRole('button', { name: 'Next' }).click();
	} else {
		await page.getByRole('button', { name: 'Skip' }).click();
	}
	await page.getByRole('combobox', { name: 'Ancestry' }).fill(species);
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('combobox', { name: 'Class' }).fill(className);
	// Attributes, vitals and abilities keep their defaults.
	for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'Enter the world' }).click();
	await expect(page).toHaveURL(/\/character$/);
}
