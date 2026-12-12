import { mkdirSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';
import {
	CAMPAIGN,
	GM,
	addLibraryItem,
	createCharacter,
	joinAsCharacter,
	logIn
} from '../e2e/fixtures';
import { gradientPng } from './png';
import { PASSWORD, PLAYERS, TV, statePath } from './paths';

// Builds a demo table through the real UI (so it cannot drift from the schema): a GM, five
// players with portraits, items with icons, coins, a scene, effects, a fight, chat and an open
// trade. Login states are saved for the device projects.

test.setTimeout(10 * 60_000);

const ICON_COLORS: Array<[number, number, number]> = [
	[255, 190, 80],
	[90, 190, 255],
	[160, 255, 160],
	[255, 110, 160]
];

async function newPage(browser: Browser): Promise<Page> {
	const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	return context.newPage();
}

async function pause(page: Page) {
	await page.waitForTimeout(250);
}

test('seed the demo table', async ({ browser, page: gm }) => {
	mkdirSync(statePath('x', true), { recursive: true });
	gm.setDefaultTimeout(10_000);
	gm.setDefaultNavigationTimeout(10_000);

	// GM account and campaign.
	await gm.goto('/');

	await expect(gm).toHaveURL(/\/setup$/);
	await gm.getByLabel('Username').fill(GM.username);
	await gm.getByLabel('Password', { exact: true }).fill(GM.password);
	await gm.getByLabel('Confirm password').fill(GM.password);
	await gm.getByLabel('Campaign name').fill(CAMPAIGN.name);
	await gm.getByLabel('Rule system').selectOption({ label: CAMPAIGN.template });
	await gm.getByRole('button', { name: 'Begin campaign' }).click();
	await expect(gm).toHaveURL(/\/admin$/);
	const code = (await gm
		.getByRole('region', { name: 'Active campaign' })
		.getByRole('status', { name: 'Invite code' })
		.textContent())!.trim();

	// Uploads: item icons and a scene background.
	await test.step('item icons and a scene background', async () => {
		await gm.goto('/uploads');
		const icons = gm.getByRole('region', { name: 'Item icons' });
		await icons.locator('input[type=file]').setInputFiles(
			ICON_COLORS.map((color, i) => ({
				name: `icon-${i}.png`,
				mimeType: 'image/png',
				buffer: gradientPng(64, 64, color, [30, 40, 90])
			}))
		);
		await expect(icons.locator('li img')).toHaveCount(ICON_COLORS.length);
		const backgrounds = gm.getByRole('region', { name: 'Scene backgrounds' });
		await backgrounds.locator('input[type=file]').setInputFiles({
			name: 'harbour.png',
			mimeType: 'image/png',
			buffer: gradientPng(1600, 900, [10, 30, 70], [120, 70, 150])
		});
		await expect(backgrounds.locator('li img').first()).toBeVisible();
	});

	// Coins: the D&D preset (copper to platinum) next to the starting gold.
	await test.step('currencies', async () => {
		await gm.goto('/admin/currencies');
		await gm.locator('select[name="preset"]').selectOption({ label: 'D&D (copper to platinum)' });
		await gm.getByRole('button', { name: 'Add missing coins' }).click();
		await expect(gm.getByLabel('Edit Platinum')).toBeVisible();
	});

	// Items.
	await test.step('items', async () => {
		await gm.goto('/admin/items');
		const items = [
			['Moon Blade', 'A curved sword that hums at night.'],
			['Sun Shield', 'Warm to the touch.'],
			['Healing Draught', 'Restores a little health.'],
			['Rope of Whispers', 'Fifty feet of rope that murmurs secrets.']
		];
		for (const [i, [name, description]] of items.entries()) {
			await addLibraryItem(gm, name, { description, iconIndex: i });
		}
	});

	// Scene, shown on screen.
	await test.step('scenes', async () => {
		await gm.goto('/admin/scenes');
		await gm.getByRole('button', { name: 'New scene', exact: true }).click();
		const scene = gm.getByRole('dialog', { name: 'New scene' });
		await scene.getByLabel('Title').fill('The Moonlit Harbour');
		await scene
			.getByLabel('Flavour text')
			.fill('Lanterns sway over black water. Something rings a bell below.');
		await scene.getByLabel('Background').selectOption({ index: 1 });
		await scene.getByRole('button', { name: 'Create scene' }).click();
		await expect(scene).toBeHidden();
		await gm.getByRole('button', { name: 'Show The Moonlit Harbour on screen' }).click();
	});

	// TV account.
	await test.step('tv', async () => {
		await gm.goto('/admin');
		const tv = gm.getByRole('region', { name: 'TV account' });
		await tv.getByLabel('Username').fill(TV.username);
		await tv.getByLabel('Password', { exact: true }).fill(TV.password);
		await tv.getByLabel('Confirm password').fill(TV.password);
		await tv.getByRole('button', { name: 'Create TV account' }).click();
		await expect(tv.getByText('TV account created.')).toBeVisible();
	});

	// Players with portraits.
	const { aria, pages } = await test.step('players', async () => {
		const pages: Page[] = [];
		for (const [i, player] of PLAYERS.entries()) {
			const page = await newPage(browser);
			await joinAsCharacter(page, code, player.name, PASSWORD);
			await createCharacter(
				page,
				player.species,
				player.className,
				gradientPng(256, 256, ICON_COLORS[i % 4], [20, 30, 80])
			);
			pages.push(page);
		}

		// GM hands out items.
		const gives: Array<[number, string]> = [
			[0, 'Moon Blade'],
			[0, 'Healing Draught'],
			[0, 'Rope of Whispers'],
			[1, 'Sun Shield'],
			[1, 'Healing Draught'],
			[2, 'Moon Blade'],
			[3, 'Rope of Whispers']
		];
		for (const [who, item] of gives) {
			await gm.goto('/admin');
			await gm.getByRole('link', { name: `Edit ${PLAYERS[who].name}` }).click();
			await gm.getByRole('link', { name: `Inventory of ${PLAYERS[who].name}` }).click();
			await gm.locator('select[name="item_id"]').selectOption({ label: item });
			await gm.getByRole('button', { name: 'Give', exact: true }).click();
			await pause(gm);
		}

		// Players: equip, purse, a self-made item and a self-added effect.
		const [aria, borin, , dax] = pages;
		await aria.goto('/inventory');
		await aria.getByRole('button', { name: 'Moon Blade' }).click();
		await aria.getByRole('button', { name: 'Equip', exact: true }).click();
		const purse = aria.getByRole('region', { name: 'Purse' });
		for (const [coin, amount] of [
			['Gold', '42'],
			['Silver', '7'],
			['Copper', '130']
		]) {
			await purse.getByLabel(`${coin} amount`).fill(amount);
			await purse
				.locator('form', { has: aria.getByLabel(`${coin} amount`) })
				.getByRole('button', { name: 'Set' })
				.click();
			await pause(aria);
		}
		await borin.goto('/inventory');
		await borin.getByRole('button', { name: 'Sun Shield' }).click();
		await borin.getByRole('button', { name: 'Equip', exact: true }).click();
		await borin.getByLabel('Gold amount').fill('15');
		await borin
			.locator('form', { has: borin.getByLabel('Gold amount') })
			.getByRole('button', { name: 'Set' })
			.click();
		await dax.goto('/inventory');
		await dax.getByRole('button', { name: 'Make a new item' }).click();
		const luckyCoin = dax.getByRole('dialog', { name: 'Make a new item' });
		await luckyCoin.getByLabel('Item name').fill('Lucky Coin');
		await luckyCoin.getByRole('button', { name: 'Create and add' }).click();
		await expect(dax.getByRole('button', { name: 'Lucky Coin' })).toBeVisible();
		await dax.goto('/character');
		await dax.getByText('Add a status effect').click();
		await dax.getByLabel('Effect name').fill('Inspired');
		await dax.getByRole('button', { name: 'Apply effect' }).click();
		await expect(dax.getByRole('button', { name: 'Effect: Inspired' })).toBeVisible();

		return { aria, borin, dax, pages };
	});

	// GM: damage, stress and effects.
	await test.step('damage, stress, effects', async () => {
		const hurt: Array<[number, string, number]> = [
			[1, 'HP', 2],
			[2, 'HP', 5],
			[3, 'HP', 1],
			[1, 'Stress', 3]
		];
		for (const [who, resource, times] of hurt) {
			await gm.goto('/admin');
			await gm.getByRole('link', { name: `Edit ${PLAYERS[who].name}` }).click();
			const button =
				resource === 'Stress'
					? gm.getByRole('button', { name: 'Raise Stress by one' })
					: gm.getByRole('button', { name: 'Lower HP by one' });
			for (let i = 0; i < times; i++) {
				await button.click();
				await pause(gm);
			}
		}
		const effects: Array<[number, string, string]> = [
			[1, 'Burning', '3'],
			[0, 'Blessed', ''],
			[2, 'Poisoned', '2'],
			[2, 'Frightened', '']
		];
		for (const [who, effect, rounds] of effects) {
			await gm.goto('/admin');
			await gm.getByRole('link', { name: `Edit ${PLAYERS[who].name}` }).click();
			await gm.getByLabel('Effect name').fill(effect);
			await gm.getByLabel('Rounds').fill(rounds);
			await gm.getByRole('button', { name: 'Apply effect' }).click();
			await expect(gm.getByRole('button', { name: `Remove ${effect}` })).toBeVisible();
		}
	});

	// Chat: the GM writes to Aria and she has not read it yet.
	await test.step('chat', async () => {
		await gm.goto('/chat');
		await gm
			.getByRole('link', { name: new RegExp(PLAYERS[0].name) })
			.first()
			.click();
		await gm.getByLabel('Message').fill('The harbour bell tolls. Roll for courage, Aria.');
		await gm.getByRole('button', { name: 'Send' }).click();
		await expect(gm.getByText('The harbour bell tolls.')).toBeVisible();
	});

	// A fight in progress.
	await test.step('combat', async () => {
		await gm.goto('/initiative');
		await gm.getByRole('button', { name: 'Start an ordered fight' }).click();
		await gm.getByLabel('NPC name').fill('Harbour Drowned');
		await gm.getByRole('textbox', { name: 'Initiative', exact: true }).first().fill('14');
		await gm.getByRole('button', { name: 'Add NPC' }).click();
		await expect(gm.getByRole('list', { name: 'Turn order' })).toContainText('Harbour Drowned');
	});

	// An open trade between Aria and Borin.
	await test.step('trades', async () => {
		await aria.goto('/trade');
		await aria.getByRole('button', { name: `Trade with ${PLAYERS[1].name}` }).click();
		await expect(
			aria.getByRole('heading', { name: `Trade with ${PLAYERS[1].name}` })
		).toBeVisible();
		await aria.getByLabel('How many of Healing Draught to offer').fill('1');
		await aria
			.locator('form', { has: aria.getByLabel('How many of Healing Draught to offer') })
			.getByRole('button', { name: 'Offer', exact: true })
			.click();
		await pause(aria);
		await aria.getByRole('button', { name: 'Lock my offer' }).click();
	});

	// Save every login for the device projects.
	await gm.context().storageState({ path: statePath('gm') });
	await pages[0].context().storageState({ path: statePath('player') });
	const tvPage = await newPage(browser);
	await logIn(tvPage, TV.username, TV.password);
	await expect(tvPage).toHaveURL(/\/display$/);
	await tvPage.context().storageState({ path: statePath('tv') });
});
