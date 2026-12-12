import { expect, test } from '@playwright/test';
import {
	createCharacter,
	joinAsCharacter,
	logInAsGm,
	openDesktop,
	readInviteCode
} from './fixtures';

test('GM runs spotlight and ordered fights; effects count down and everyone follows live', async ({
	browser
}, testInfo) => {
	// The fight is campaign-wide, so run this once, not per device size.
	test.skip(testInfo.project.name !== 'laptop');
	const name = `Fighter ${testInfo.retry}`;

	const { context: playerContext, page: player } = await openDesktop(browser);
	const { context: gmContext, page: gm } = await openDesktop(browser);
	const order = gm.getByRole('list', { name: 'Turn order' });
	const row = order.getByRole('listitem').filter({ hasText: name });

	await test.step('a player joins and the GM puts a one-round effect on them', async () => {
		await joinAsCharacter(player, await readInviteCode(browser), name, 'secret-123');
		await createCharacter(player);

		await logInAsGm(gm);
		// A one-round effect, so it expires when the first round ends.
		await gm.getByRole('link', { name: `Edit ${name}` }).click();
		await gm.getByLabel('Effect name').fill('Burning');
		await gm.getByLabel('Rounds').fill('1');
		await gm.getByRole('button', { name: 'Apply effect' }).click();
		await expect(gm.getByRole('button', { name: 'Remove Burning' })).toBeVisible();
	});

	await test.step('the GM starts a spotlight fight', async () => {
		await gm.goto('/initiative');
		await expect(gm.getByText('No fight is running.')).toBeVisible();
		await gm.getByRole('button', { name: 'Start a spotlight fight' }).click();
		await expect(row).toBeVisible();
	});

	await test.step('the player raises a hand and the GM gives them the spotlight', async () => {
		await player.goto('/combat');
		await expect(player.getByRole('list', { name: 'Turn order' })).toContainText(name);
		await player.getByRole('button', { name: 'Ask for the spotlight' }).click();
		await expect(player.getByRole('button', { name: 'Lower your hand' })).toBeVisible();
		await expect(row.getByText('Hand raised')).toBeVisible();

		await gm.getByRole('button', { name: 'Spotlight the first hand' }).click();
		await expect(player.getByText('The spotlight is on you!')).toBeVisible();
	});

	await test.step('the GM raises Fear', async () => {
		await gm.getByRole('button', { name: 'Raise Fear' }).click();
		await expect(gm.getByRole('status', { name: 'Fear' })).toHaveText('1');
	});

	await test.step('ending the round ticks the effect away and logs it', async () => {
		await gm.getByRole('button', { name: 'End the round' }).click();
		await expect(gm.getByText(`Burning fades from ${name}.`)).toBeVisible();
		await expect(player.getByText('The spotlight is on you!')).toBeHidden();
		await player.goto('/character');
		await expect(player.getByText('No status effects.')).toBeVisible();
		await gm.getByRole('button', { name: 'End the fight' }).click();
		await expect(gm.getByText('No fight is running.')).toBeVisible();
	});

	await test.step('in an ordered fight an NPC acts first, then the player', async () => {
		await gm.getByRole('button', { name: 'Start an ordered fight' }).click();
		await expect(row).toBeVisible();
		await gm.getByLabel('NPC name').fill('Goblin');
		await gm.getByRole('textbox', { name: 'Initiative', exact: true }).first().fill('15');
		await gm.getByRole('button', { name: 'Add NPC' }).click();
		await expect(order.getByRole('listitem').first()).toContainText('Goblin');
		await gm.getByLabel(`Set initiative of ${name}`).fill('10');
		await gm.getByLabel(`Set initiative of ${name}`).locator('xpath=following::button[1]').click();

		await gm.getByRole('button', { name: 'Next turn' }).click();
		await expect(order.getByRole('listitem').first()).toHaveAttribute('aria-current', 'true');
		await gm.getByRole('button', { name: 'Next turn' }).click();
		await expect(row).toHaveAttribute('aria-current', 'true');
		await player.goto('/combat');
		await expect(player.getByText('It is your turn!')).toBeVisible();
	});

	await test.step('the GM ends the fight', async () => {
		await gm.getByRole('button', { name: 'End the fight' }).click();
		await expect(gm.getByText('No fight is running.')).toBeVisible();
	});

	await Promise.all([gmContext.close(), playerContext.close()]);
});
