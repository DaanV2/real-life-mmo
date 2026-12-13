import { expect, test } from '@playwright/test';
import { createCharacter, joinAsCharacter, logInAsGm, readInviteCode } from './fixtures';

// 1x1 transparent PNG.
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
	'base64'
);

test('item icons, equipping, the GM trade monitor and the join QR on the TV', async ({
	browser
}, testInfo) => {
	// Everything here is campaign-wide, so run it once, not per device size.
	test.skip(testInfo.project.name !== 'laptop');
	const tag = `${testInfo.retry}`;
	const alice = `Gear Alice ${tag}`;
	const bob = `Gear Bob ${tag}`;
	const item = `Sun Shield ${tag}`;
	const code = await readInviteCode(browser);

	const aliceContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const page = await aliceContext.newPage();
	await joinAsCharacter(page, code, alice, 'secret-123');
	await createCharacter(page);
	const bobContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const bobPage = await bobContext.newPage();
	await joinAsCharacter(bobPage, code, bob, 'secret-123');
	await createCharacter(bobPage);

	// GM: upload an item icon, create an item that uses it, give it to Alice.
	const gmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const gm = await gmContext.newPage();
	await logInAsGm(gm);
	await gm.goto('/uploads');
	const icons = gm.getByRole('region', { name: 'Item icons' });
	await icons
		.locator('input[type=file]')
		.setInputFiles({ name: 'shield.png', mimeType: 'image/png', buffer: PNG });
	await expect(icons.getByText('Uploaded', { exact: true })).toBeVisible();

	await gm.goto('/admin/items');
	await gm.getByRole('button', { name: 'New item' }).click();
	const form = gm.getByRole('dialog', { name: 'New item' });
	await form.getByLabel('Item name').fill(item);
	// The first radio is "None"; the next one is an uploaded icon.
	await form.getByRole('radio').nth(1).check({ force: true });
	await form.getByRole('button', { name: 'Add item' }).click();
	await expect(form).toBeHidden();
	await expect(gm.getByRole('rowheader', { name: item })).toBeVisible();

	await gm.goto('/admin');
	await gm.getByRole('link', { name: `Edit ${alice}` }).click();
	await gm.getByRole('link', { name: `Inventory of ${alice}` }).click();
	await gm.locator('select[name="item_id"]').selectOption({ label: item });
	await gm.getByRole('button', { name: 'Give', exact: true }).click();

	// The icon renders in Alice's grid and details; she equips the item.
	await page.goto('/inventory');
	const slot = page.getByRole('button', { name: item });
	await expect(slot.locator('img')).toBeVisible();
	await slot.click();
	await expect(page.locator('img.details__icon')).toBeVisible();
	await page.getByRole('button', { name: 'Equip', exact: true }).click();
	await expect(page.getByRole('button', { name: `${item} (equipped)` })).toBeVisible();
	await expect(page.getByText('Equipped', { exact: true })).toBeVisible();

	// The TV board shows the worn item and a join QR that points at /join with the code.
	await gm.goto('/display');
	await expect(gm.getByRole('list', { name: 'Equipped' }).getByText(item).first()).toBeVisible();
	const qr = gm.getByRole('img', { name: /QR code that opens/ });
	await expect(qr).toBeVisible();
	await expect(qr).toHaveAttribute(
		'aria-label',
		new RegExp(`/join\\?code=${code.replace('-', '')}`)
	);

	// The admin page shows the table address with its own QR.
	await gm.goto('/admin');
	await expect(gm.getByRole('img', { name: /QR code that opens http/ })).toBeVisible();

	// The TV control page hides the join QR and the players on the TV, and shows them again.
	await gm.goto('/admin/tv');
	await gm.getByRole('button', { name: 'Hide QR' }).click();
	await expect(gm.getByRole('button', { name: 'Show QR' })).toBeVisible();
	await gm.goto('/display');
	await expect(gm.getByRole('list', { name: 'Equipped' }).first()).toBeVisible();
	await expect(gm.getByRole('img', { name: /QR code that opens/ })).toHaveCount(0);
	await gm.goto('/admin/tv');
	await gm.getByRole('button', { name: 'Hide players' }).click();
	await expect(gm.getByRole('button', { name: 'Show players' })).toBeVisible();
	await gm.goto('/display');
	await expect(gm.getByRole('list', { name: 'Equipped' })).toHaveCount(0);
	await gm.goto('/admin/tv');
	await gm.getByRole('button', { name: 'Show players' }).click();
	await expect(gm.getByRole('button', { name: 'Hide players' })).toBeVisible();
	await gm.getByRole('button', { name: 'Show QR' }).click();
	await expect(gm.getByRole('button', { name: 'Hide QR' })).toBeVisible();

	// Alice puts the item on the table; the GM's read-only monitor lists the trade with its icon.
	await bobPage.goto('/trade');
	await page.goto('/trade');
	await page.getByRole('button', { name: `Trade with ${bob}` }).click();
	await expect(page.getByRole('heading', { name: `Trade with ${bob}` })).toBeVisible();
	await page.getByLabel(`How many of ${item} to offer`).fill('1');
	await page
		.getByRole('listitem')
		.filter({ hasText: item })
		.getByRole('button', { name: 'Offer' })
		.click();
	await expect(page.getByRole('button', { name: item }).locator('img')).toBeVisible();

	await gm.goto('/admin/trades');
	const trade = gm.getByRole('region', { name: `${alice} and ${bob}` });
	await expect(trade.getByRole('button', { name: item }).locator('img')).toBeVisible();
	await expect(trade.getByRole('button', { name: 'Offer' })).toHaveCount(0);

	// Walking away empties the monitor without a reload.
	await page.getByRole('button', { name: 'Cancel trade' }).click();
	await expect(trade).toHaveCount(0);

	// Deleting an upload asks first.
	await gm.goto('/uploads');
	const files = icons.getByRole('button', { name: /^Delete / });
	const count = await files.count();
	await files.first().click();
	await gm.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
	await expect(files).toHaveCount(count);
	await files.first().click();
	await gm.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(files).toHaveCount(count - 1);
});
