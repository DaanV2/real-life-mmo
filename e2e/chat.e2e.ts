import { expect, test } from '@playwright/test';
import {
	createCharacter,
	joinAsCharacter,
	logInAsGm,
	openDesktop,
	readInviteCode
} from './fixtures';

test('chat messages arrive live with an unread badge, and only for the two participants', async ({
	page,
	browser
}, testInfo) => {
	test.slow();
	const tag = `${testInfo.project.name} ${testInfo.retry}${testInfo.repeatEachIndex}`;
	const name = `Chatty ${tag}`;
	const code = await readInviteCode(browser);
	const otherContext = await browser.newContext();
	const other = await otherContext.newPage();
	const { context: gmContext, page: gm } = await openDesktop(browser);

	await test.step('a player and a bystander join', async () => {
		await joinAsCharacter(page, code, name, 'secret-123');
		await createCharacter(page);

		// A second player who is not part of the conversation.
		await joinAsCharacter(other, code, `Nosy ${tag}`, 'secret-123');
		await createCharacter(other);
		await other.goto('/chat');
	});

	await test.step('the GM messages the player', async () => {
		await logInAsGm(gm);
		await gm.getByRole('link', { name: 'Chat', exact: true }).click();
		await gm.getByRole('link', { name }).click();
		await gm.getByLabel('Message', { exact: true }).fill('Welcome, adventurer');
		await gm.getByRole('button', { name: 'Send' }).click();
		await expect(gm.getByRole('list', { name: 'Messages' })).toContainText('Welcome, adventurer');
	});

	await test.step('the player sees an unread badge without reloading and reads the message', async () => {
		await expect(page.getByRole('link', { name: /Chat.*1 unread/ })).toBeVisible();
		await page.getByRole('link', { name: /^Chat/ }).click();
		await page.getByRole('link', { name: /Game master|gamemaster/ }).click();
		await expect(page.getByRole('list', { name: 'Messages' })).toContainText('Welcome, adventurer');
		await expect(page.getByRole('link', { name: /Chat.*unread/ })).toHaveCount(0);
	});

	await test.step("the player's reply shows up live on the GM's open conversation", async () => {
		await page.getByLabel('Message', { exact: true }).fill('Greetings, GM');
		await page.getByRole('button', { name: 'Send' }).click();
		await expect(gm.getByRole('list', { name: 'Messages' })).toContainText('Greetings, GM');
	});

	await test.step('the bystander got neither a badge nor the text', async () => {
		await expect(other.getByRole('link', { name: /Chat.*unread/ })).toHaveCount(0);
		await expect(other.getByText('Welcome, adventurer')).toHaveCount(0);
	});

	await gmContext.close();
	await otherContext.close();
});
