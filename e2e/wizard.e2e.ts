import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, joinAsCharacter, readInviteCode } from './fixtures';

// A 1×1 PNG, enough for the browser to decode, crop and re-encode.
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64'
);

test('a new character goes through the wizard with a portrait', async ({
	page,
	browser
}, testInfo) => {
	const name = `Wizard ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	await joinAsCharacter(page, await readInviteCode(browser), name, 'secret-123');
	await expect(page).toHaveURL(/\/create$/);

	// The rest of the app stays closed until the character is created.
	await page.goto('/inventory');
	await expect(page).toHaveURL(/\/create$/);

	// Portrait: choose a file, crop, save.
	await page.getByLabel('Choose image').setInputFiles({
		name: 'me.png',
		mimeType: 'image/png',
		buffer: PNG
	});
	await page.getByLabel('Pixel-art look').check();
	await page.getByRole('button', { name: 'Use this portrait' }).click();
	await expect(page.getByRole('img', { name: 'Your portrait' })).toBeVisible();
	await page.getByRole('button', { name: 'Next' }).click();

	// Species and class: required, free text with suggestions.
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByRole('combobox', { name: 'Ancestry' })).toBeFocused();
	await page.getByRole('combobox', { name: 'Ancestry' }).fill('Clank');
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('combobox', { name: 'Class' }).fill('Sky Pirate');
	await page.getByRole('button', { name: 'Next' }).click();

	// Attributes (Daggerheart traits are their own modifier), with the +/− buttons.
	await page.getByRole('button', { name: 'Increase Agility' }).click();
	await page.getByRole('button', { name: 'Increase Agility' }).click();
	await expect(page.getByRole('spinbutton', { name: 'Agility' })).toHaveValue('2');
	await page.getByRole('button', { name: 'Decrease Strength' }).click();
	await expect(page.getByRole('spinbutton', { name: 'Strength' })).toHaveValue('-1');
	await page.getByRole('button', { name: 'Next' }).click();

	// Vitals: typing still works too.
	await page.getByRole('spinbutton', { name: 'Max Hope' }).fill('2');
	await page.getByRole('spinbutton', { name: 'Evasion' }).fill('12');
	await page.getByRole('button', { name: 'Next' }).click();

	// Abilities: add one.
	await page.getByRole('button', { name: 'Add ability' }).click();
	const ability = page.getByRole('group', { name: 'Ability 1' });
	await ability.getByRole('textbox', { name: 'Name' }).fill('Grappling Hook');
	await ability.getByRole('textbox', { name: 'Cost' }).fill('1 Hope');
	await ability.getByRole('textbox', { name: 'Range' }).fill('Far');
	await expectNoHorizontalScroll(page);
	await page.getByRole('button', { name: 'Next' }).click();

	await expect(page.getByText('Sky Pirate, level 1')).toBeVisible();
	await page.getByRole('button', { name: 'Enter the world' }).click();

	// The character sheet shows what was entered.
	await expect(page).toHaveURL(/\/character$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	await expect(page.getByText('Clank Sky Pirate, level 1')).toBeVisible();
	await expect(page.getByText('Grappling Hook')).toBeVisible();
	await expectNoHorizontalScroll(page);
	await expect(page.locator('.hero__portrait img')).toHaveAttribute(
		'src',
		/\/uploads\/portraits\//
	);
	await expect(
		page.getByRole('group', { name: 'Hope' }).or(page.getByText('Hope 2/2'))
	).toBeVisible();

	// The wizard can't be run twice.
	await page.goto('/create');
	await expect(page).toHaveURL(/\/character$/);
});
