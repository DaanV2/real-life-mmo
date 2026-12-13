import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import { animatedPng } from './apng';
import { statePath } from './paths';

// The README demo: a few hand-picked screens from the seeded demo table, saved to docs/images/demo/,
// plus `reel.png`, an animated PNG that walks through them with a caption on each frame.

const OUT = join('docs', 'images', 'demo');
const PHONE = { ...devices['Pixel 7'], deviceScaleFactor: 2 };

type Role = 'player' | 'gm' | 'tv';

async function open(
	browser: Browser,
	role: Role,
	use: Parameters<Browser['newContext']>[0],
	colorScheme: 'light' | 'dark' = 'dark'
): Promise<Page> {
	const context = await browser.newContext({
		...use,
		colorScheme,
		reducedMotion: 'reduce',
		storageState: statePath(role)
	});
	return context.newPage();
}

async function shoot(page: Page, url: string): Promise<Buffer> {
	await page.goto(url);
	// The event stream never idles, so wait for the page itself and a beat for images.
	await expect(page.locator('main, h1').first()).toBeVisible();
	await page.waitForTimeout(800);
	return page.screenshot();
}

function dataUri(buffer: Buffer, type: string): string {
	return `data:${type};base64,${buffer.toString('base64')}`;
}

const font = (file: string) =>
	dataUri(readFileSync(join('node_modules', '@fontsource', file)), 'font/woff2');

const STAGE_CSS = `
@font-face { font-family: Display; font-weight: 600; src: url(${font('oxanium/files/oxanium-latin-600-normal.woff2')}); }
@font-face { font-family: Body; src: url(${font('atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2')}); }
* { box-sizing: border-box; margin: 0; }
body {
	width: 1280px; height: 720px; overflow: hidden; color: #e8f1ff; font-family: Body, sans-serif;
	background: radial-gradient(ellipse at 30% 20%, #1d3a78 0%, #0b1430 55%, #050916 100%);
	display: flex; align-items: center; justify-content: center; gap: 72px; padding: 48px;
}
.text { max-width: 470px; }
.kicker { font: 600 18px Display, sans-serif; letter-spacing: .18em; text-transform: uppercase; color: #7cc4ff; }
h1 { font: 600 46px/1.1 Display, sans-serif; margin: 14px 0 18px; text-shadow: 0 0 24px #3d8bff88; }
p { font-size: 22px; line-height: 1.45; color: #b9c9e6; }
.phone {
	height: 640px; aspect-ratio: 412 / 915; border-radius: 40px; padding: 10px; background: #0c1222;
	box-shadow: 0 0 0 2px #4a6fb5, 0 0 60px #3d8bff55;
}
.phone img { width: 100%; height: 100%; border-radius: 30px; object-fit: cover; object-position: top; }
.screen { width: 700px; border-radius: 14px; overflow: hidden; box-shadow: 0 0 0 2px #4a6fb5, 0 0 60px #3d8bff55; }
.screen img { display: block; width: 100%; }
.full { padding: 0; display: block; position: relative; }
.full > img { width: 1280px; height: 720px; display: block; }
.full .caption {
	position: absolute; left: 0; right: 0; bottom: 0; padding: 28px 48px;
	padding-top: 64px; background: linear-gradient(transparent, #050916f7 40%);
}
.full h1 { font-size: 34px; margin: 6px 0 0; }
`;

type Frame = {
	kicker: string;
	title: string;
	body: string;
	image: Buffer;
	layout: 'phone' | 'screen' | 'full';
};

async function compose(page: Page, frame: Frame): Promise<Buffer> {
	const img = `<img src="${dataUri(frame.image, 'image/png')}" alt="">`;
	const text = `<div class="kicker">${frame.kicker}</div><h1>${frame.title}</h1><p>${frame.body}</p>`;
	const body =
		frame.layout === 'full'
			? `<body class="full">${img}<div class="caption">${text}</div></body>`
			: `<body><div class="text">${text}</div><div class="${frame.layout}">${img}</div></body>`;
	await page.setContent(
		`<!doctype html><html><head><style>${STAGE_CSS}</style></head>${body}</html>`
	);
	await page.evaluate(() => document.fonts.ready);
	return page.screenshot();
}

test('demo reel', async ({ browser }) => {
	test.setTimeout(5 * 60_000);
	mkdirSync(OUT, { recursive: true });

	// The TV party board, in both themes for the README's light/dark hero image.
	const tvSize = { viewport: { width: 1600, height: 900 } };
	const tvDark = await shoot(await open(browser, 'tv', tvSize, 'dark'), '/display');
	const tvLight = await shoot(await open(browser, 'tv', tvSize, 'light'), '/display');
	writeFileSync(join(OUT, 'tv-dark.png'), tvDark);
	writeFileSync(join(OUT, 'tv-light.png'), tvLight);

	// A player's phone.
	const phone = await open(browser, 'player', PHONE);
	const shots: Record<string, Buffer> = {};
	for (const route of ['character', 'inventory', 'combat', 'trade', 'chat']) {
		shots[route] = await shoot(phone, `/${route}`);
	}
	for (const route of ['character', 'inventory', 'combat']) {
		writeFileSync(join(OUT, `phone-${route}.png`), shots[route]);
	}

	// The GM's laptop.
	const gm = await open(browser, 'gm', { viewport: { width: 1280, height: 800 } });
	const admin = await shoot(gm, '/admin');
	const initiative = await shoot(gm, '/initiative');
	writeFileSync(join(OUT, 'gm-admin.png'), admin);

	const frames: Frame[] = [
		{
			layout: 'full',
			kicker: 'Real-Life MMO',
			title: 'Your tabletop game, with an MMO interface',
			body: 'The TV shows the scene, the party and whose turn it is.',
			image: tvDark
		},
		{
			layout: 'phone',
			kicker: 'On every phone',
			title: 'Your character sheet',
			body: 'Health, stress, attributes and status effects, updated live as the GM changes them.',
			image: shots.character
		},
		{
			layout: 'phone',
			kicker: 'Inventory',
			title: 'Gear and coins',
			body: 'Equip items, track your purse and make your own loot.',
			image: shots.inventory
		},
		{
			layout: 'phone',
			kicker: 'Combat',
			title: 'Know the fight at a glance',
			body: 'Turn order, effects and your own stats in one place. The dice stay on the table.',
			image: shots.combat
		},
		{
			layout: 'phone',
			kicker: 'Trade',
			title: 'Swap items safely',
			body: 'Both players lock their offer before anything changes hands.',
			image: shots.trade
		},
		{
			layout: 'phone',
			kicker: 'Chat',
			title: 'Whisper to the table',
			body: 'Private messages between players and the Game Master.',
			image: shots.chat
		},
		{
			layout: 'screen',
			kicker: 'For the Game Master',
			title: 'Run the campaign from a laptop',
			body: 'Characters, items, coins, scenes and invites in one admin panel.',
			image: admin
		},
		{
			layout: 'screen',
			kicker: 'Initiative',
			title: 'Order the fight',
			body: 'Add NPCs, step through turns, and the TV and phones follow along.',
			image: initiative
		}
	];

	const stage = await (
		await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
	).newPage();
	const composed: Buffer[] = [];
	for (const frame of frames) composed.push(await compose(stage, frame));
	writeFileSync(join(OUT, 'reel.png'), animatedPng(composed, 3500));
});
