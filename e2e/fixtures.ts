import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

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
	const page = await context.newPage();
	await logInAsGm(page);
	const code = await page
		.getByRole('region', { name: 'Active campaign' })
		.getByRole('status', { name: 'Invite code' })
		.textContent();
	await context.close();
	return code!.trim();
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

/** Opens a fresh laptop-sized browser context with one page (its own cookies and session). */
export async function openDesktop(
	browser: Browser
): Promise<{ context: BrowserContext; page: Page }> {
	const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	return { context, page: await context.newPage() };
}

/**
 * GM: adds an item to the library through the "New item" modal on /admin/items, optionally with a
 * description and the n-th uploaded icon (0 is the first icon, after "None").
 */
export async function addLibraryItem(
	gm: Page,
	name: string,
	options: { description?: string; iconIndex?: number } = {}
) {
	await gm.goto('/admin/items');
	await gm.getByRole('button', { name: 'New item', exact: true }).click();
	const dialog = gm.getByRole('dialog', { name: 'New item' });
	await dialog.getByLabel('Item name').fill(name);
	if (options.description) {
		await dialog.getByLabel('Description (optional)').fill(options.description);
	}
	// The first radio is "None"; the next ones are the uploaded icons.
	if (options.iconIndex !== undefined) {
		await dialog
			.getByRole('radio')
			.nth(options.iconIndex + 1)
			.check({ force: true });
	}
	await dialog.getByRole('button', { name: 'Add item' }).click();
	await expect(dialog).toBeHidden();
	await expect(gm.getByLabel(`Edit ${name}`)).toBeVisible();
}

/** GM: gives one of a library item to a character, through the character's inventory page. */
export async function giveItem(gm: Page, character: string, item: string) {
	await gm.goto('/admin');
	await gm.getByRole('link', { name: `Edit ${character}` }).click();
	await gm.getByRole('link', { name: `Inventory of ${character}` }).click();
	await gm.locator('select[name="item_id"]').selectOption({ label: item });
	await gm.getByRole('button', { name: 'Give', exact: true }).click();
}

/** GM: creates the TV account from the admin page. */
export async function createTvAccount(gm: Page, username: string, password: string) {
	await gm.goto('/admin');
	const tv = gm.getByRole('region', { name: 'TV account' });
	await tv.getByLabel('Username').fill(username);
	await tv.getByLabel('Password', { exact: true }).fill(password);
	await tv.getByLabel('Confirm password').fill(password);
	await tv.getByRole('button', { name: 'Create TV account' }).click();
	await expect(tv.getByText('TV account created.')).toBeVisible();
}
