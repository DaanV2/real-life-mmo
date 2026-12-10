import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

test('GM edits and status effects reach the player live', async ({ page, browser }, testInfo) => {
	const name = `Live ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	await joinAsCharacter(page, await readInviteCode(browser), name, 'secret-123');
	await createCharacter(page);
	await expect(page.getByText('No status effects.')).toBeVisible();

	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	await gm.getByRole('link', { name: `Edit ${name}` }).click();
	await expect(gm.getByRole('heading', { level: 1 })).toHaveText(`Editing ${name}`);

	// Apply an effect: the player's open page updates without a reload.
	await gm.getByLabel('Effect name').fill('Poisoned');
	await gm.getByLabel('Rounds').fill('3');
	await gm.getByRole('button', { name: 'Apply effect' }).click();
	await expect(page.getByRole('button', { name: 'Effect: Poisoned' })).toBeVisible();

	// Quick adjust keeps the current values (HP starts full, Stress empty).
	await gm.getByRole('button', { name: 'Raise Stress by one' }).click();
	await expect(gm.getByText('1 / 6')).toBeVisible();

	await gm.getByRole('button', { name: 'Remove Poisoned' }).click();
	await expect(page.getByText('No status effects.')).toBeVisible();
	await gmContext.close();
});
