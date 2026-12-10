import { expect, test } from '@playwright/test';
import {
	createCharacter,
	joinAsCharacter,
	logInAsGm,
	openDesktop,
	readInviteCode
} from './fixtures';

test('GM edits and status effects reach the player live', async ({ page, browser }, testInfo) => {
	const name = `Live ${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const { context: gmContext, page: gm } = await openDesktop(browser);

	await test.step('a player joins and has no status effects', async () => {
		await joinAsCharacter(page, await readInviteCode(browser), name, 'secret-123');
		await createCharacter(page);
		await expect(page.getByText('No status effects.')).toBeVisible();
	});

	await test.step("the GM opens the player's character editor", async () => {
		await logInAsGm(gm);
		await gm.getByRole('link', { name: `Edit ${name}` }).click();
		await expect(gm.getByRole('heading', { level: 1 })).toHaveText(`Editing ${name}`);
	});

	await test.step("applying an effect updates the player's open page without a reload", async () => {
		await gm.getByLabel('Effect name').fill('Poisoned');
		await gm.getByLabel('Rounds').fill('3');
		await gm.getByRole('button', { name: 'Apply effect' }).click();
		await expect(page.getByRole('button', { name: 'Effect: Poisoned' })).toBeVisible();
	});

	await test.step('quick adjust keeps the current values', async () => {
		// HP starts full, Stress empty.
		await gm.getByRole('button', { name: 'Raise Stress by one' }).click();
		await expect(gm.getByText('1 / 6')).toBeVisible();
	});

	await test.step('removing the effect clears it for the player', async () => {
		await gm.getByRole('button', { name: 'Remove Poisoned' }).click();
		await expect(page.getByText('No status effects.')).toBeVisible();
	});

	await gmContext.close();
});
