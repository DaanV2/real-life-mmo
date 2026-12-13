import { expect, test, type Page } from '@playwright/test';
import { CAMPAIGN, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

async function createTemplate(page: Page, name: string) {
	await page.goto('/admin/templates/new');
	await page.getByLabel('Rule system name').fill(name);
	await page.getByLabel('What species is called').fill('Origin');
	await page.getByLabel('What class is called').fill('Role');
	// The starting attribute and the HP resource are already there.
	await page
		.getByRole('group', { name: 'Attribute 1' })
		.getByLabel('Name', { exact: true })
		.fill('Grit');
	await page.getByRole('button', { name: 'Add stat' }).click();
	const stat = page.getByRole('group', { name: 'Stat 1' });
	await stat.getByLabel('Name', { exact: true }).fill('Luck');
	await stat.getByLabel('Default').fill('3');
	// Rename the cost field and hide the range field.
	await page.getByLabel('Cost field label').fill('Energy');
	await page.getByLabel('Range field label').fill('');
	await page.getByRole('button', { name: 'Save rule system' }).click();
	await expect(page).toHaveURL(/\/admin\/templates$/);
	await expect(page.getByRole('strong').filter({ hasText: name })).toBeVisible();
}

test('GM builds a custom rule system and the table plays with it', async ({
	browser
}, testInfo) => {
	// Switching the active campaign is table-wide, so run this once, not per device size.
	test.skip(testInfo.project.name !== 'laptop');
	const suffix = `${testInfo.retry}`;
	const templateName = `Cyber Rules ${suffix}`;
	const campaignName = `Neon Nights ${suffix}`;

	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);

	try {
		// Invalid input is refused with a message, and the form keeps what was typed.
		await gm.goto('/admin/templates/new');
		await gm.getByLabel('Rule system name').fill('Broken');
		await gm
			.getByRole('group', { name: 'Attribute 1' })
			.getByLabel('Name', { exact: true })
			.fill('Grit');
		await gm.getByRole('group', { name: 'Attribute 1' }).getByLabel('Minimum').fill('50');
		await gm.getByRole('button', { name: 'Save rule system' }).click();
		await expect(gm.getByRole('alert')).toContainText('Check the numbers');
		await expect(gm.getByLabel('Rule system name')).toHaveValue('Broken');

		await createTemplate(gm, templateName);

		// A second, unused one can be deleted again.
		await createTemplate(gm, `Throwaway ${suffix}`);
		await gm.getByRole('button', { name: `Delete Throwaway ${suffix}` }).click();
		await gm.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
		await expect(gm.getByText(`Throwaway ${suffix}`)).toHaveCount(0);

		// Editing: add an attribute.
		await gm.getByRole('link', { name: `Edit ${templateName}` }).click();
		await gm.getByRole('button', { name: 'Add attribute' }).click();
		await gm
			.getByRole('group', { name: 'Attribute 2' })
			.getByLabel('Name', { exact: true })
			.fill('Chrome');
		await gm.getByRole('button', { name: 'Save rule system' }).click();
		await expect(gm.getByText('2 attributes, 1 resources')).toBeVisible();

		// It shows up when creating a campaign; make it the active one.
		await gm.goto('/admin');
		const create = gm.getByRole('region', { name: 'New campaign' });
		await create.getByLabel('Campaign name').fill(campaignName);
		await create.getByLabel('Rule system').selectOption({ label: templateName });
		await create.getByLabel('Make this the active campaign').check();
		await create.getByRole('button', { name: 'Create campaign' }).click();
		await expect(
			gm.getByRole('region', { name: 'Active campaign' }).getByText(templateName)
		).toBeVisible();

		// A rule system that a campaign uses cannot be deleted.
		await gm.goto('/admin/templates');
		await gm.getByRole('button', { name: `Delete ${templateName}` }).click();
		await gm.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
		await expect(gm.getByRole('alert')).toContainText('still uses this rule system');

		// A player goes through the wizard with the custom fields.
		const playerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
		const player = await playerContext.newPage();
		const code = await readInviteCode(browser);
		const name = `Chromed ${suffix}`;
		await joinAsCharacter(player, code, name, 'secret-123');
		await expect(player).toHaveURL(/\/create$/);
		await player.getByRole('button', { name: 'Skip' }).click();
		await player.getByRole('combobox', { name: 'Origin' }).fill('Android');
		await player.getByRole('button', { name: 'Next' }).click();
		await player.getByRole('combobox', { name: 'Role' }).fill('Runner');
		await player.getByRole('button', { name: 'Next' }).click();
		await expect(player.getByRole('spinbutton', { name: 'Grit' })).toBeVisible();
		await expect(player.getByRole('spinbutton', { name: 'Chrome' })).toBeVisible();
		await player.getByRole('button', { name: 'Next' }).click();
		await expect(player.getByRole('spinbutton', { name: 'Max HP' })).toBeVisible();
		await expect(player.getByRole('spinbutton', { name: 'Luck' })).toHaveValue('3');
		await player.getByRole('button', { name: 'Next' }).click();
		await player.getByRole('button', { name: 'Add ability' }).click();
		const ability = player.getByRole('group', { name: 'Ability 1' });
		await ability.getByRole('textbox', { name: 'Name' }).fill('Overclock');
		await ability.getByRole('textbox', { name: 'Energy' }).fill('2 power');
		await expect(ability.getByRole('textbox', { name: 'Range' })).toHaveCount(0);
		await player.getByRole('button', { name: 'Next' }).click();
		await player.getByRole('button', { name: 'Enter the world' }).click();
		await expect(player).toHaveURL(/\/character$/);
		await expect(player.getByText('Android Runner, level 1')).toBeVisible();
		await expect(player.getByText('Overclock')).toBeVisible();
		await expect(player.getByText('2 power')).toBeVisible();
		await expect(player.getByText('Grit')).toBeVisible();
		await expect(player.getByText('Luck')).toBeVisible();
		await playerContext.close();
	} finally {
		// Give the table back to the campaign the other tests use.
		await gm.goto('/admin');
		const activate = gm.getByRole('button', { name: `Activate ${CAMPAIGN.name}` });
		if (await activate.isVisible()) await activate.click();
		await expect(
			gm.getByRole('region', { name: 'Active campaign' }).getByText(CAMPAIGN.name)
		).toBeVisible();
		await gmContext.close();
	}
});
