import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

test('the GM sends a minigame, the player plays it, and the GM sees the result live', async ({
	page,
	browser
}, testInfo) => {
	const tag = `${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const name = `Picker ${tag}`;
	const code = await readInviteCode(browser);
	await joinAsCharacter(page, code, name, 'secret-123');
	await createCharacter(page);

	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	await gm.goto('/admin/minigames');
	await gm.getByRole('button', { name: 'Send a minigame' }).click();
	const dialog = gm.getByRole('dialog');
	await dialog.getByLabel('Player').selectOption({ label: name });
	await dialog.getByLabel('Minigame').selectOption({ label: 'Lockpicking' });
	await dialog.getByLabel('Difficulty').selectOption({ label: 'Hard' });
	await dialog.getByLabel('Lockpicks').fill('2');
	await dialog.getByRole('button', { name: 'Send', exact: true }).click();
	await expect(dialog).toBeHidden();
	const row = gm.getByRole('row', { name: new RegExp(name) });
	await expect(row).toContainText('Waiting');

	// The player gets a notice without reloading and opens the game from it.
	const notices = page.getByRole('status', { name: 'Minigames' });
	await expect(notices).toContainText('The GM sent you a minigame: Lockpicking');
	await notices.getByRole('link', { name: 'Play' }).click();
	await expect(page.getByRole('heading', { name: 'Lockpicking', level: 1 })).toBeVisible();
	await expect(page.getByText('Hard')).toBeVisible();
	await page.getByRole('button', { name: 'Start' }).click();
	await expect(page.getByText('Picks left: 2')).toBeVisible();
	await page.getByRole('button', { name: 'Give up' }).click();
	await expect(page.getByText('Failed', { exact: true })).toBeVisible();
	await expect(notices).not.toContainText('Lockpicking');

	// The GM sees the result on whatever page they are on, and can dismiss it.
	await gm.goto('/initiative');
	const gmNotices = gm.getByRole('status', { name: 'Minigames' });
	await expect(gmNotices).toContainText(`${name} played Lockpicking: Failed`);
	await gmNotices.getByRole('button', { name: `Dismiss the result of ${name}` }).click();
	await expect(gmNotices).not.toContainText(name);
	await gm.goto('/admin/minigames');
	await expect(gm.getByRole('row', { name: new RegExp(name) })).toContainText('Failed');
	await gmContext.close();
});

test('the GM can take back a minigame the player has not played', async ({
	page,
	browser
}, testInfo) => {
	const tag = `${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const name = `Unlucky ${tag}`;
	const code = await readInviteCode(browser);
	await joinAsCharacter(page, code, name, 'secret-123');
	await createCharacter(page);

	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	await gm.goto('/admin/minigames');
	await gm.getByRole('button', { name: 'Send a minigame' }).click();
	await gm.getByRole('dialog').getByLabel('Player').selectOption({ label: name });
	await gm.getByRole('dialog').getByRole('button', { name: 'Send', exact: true }).click();

	const notices = page.getByRole('status', { name: 'Minigames' });
	await expect(notices).toContainText('Lockpicking');

	await gm.getByRole('button', { name: `Take back Lockpicking from ${name}` }).click();
	await gm.getByRole('dialog').getByRole('button', { name: 'Take back' }).click();
	await expect(gm.getByRole('row', { name: new RegExp(name) })).toContainText('Cancelled');
	await expect(notices).not.toContainText('Lockpicking');
	await gmContext.close();
});
