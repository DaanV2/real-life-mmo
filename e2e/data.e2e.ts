import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, logInAsGm } from './fixtures';

test('the GM exports a campaign and imports it again', async ({ page }, testInfo) => {
	await logInAsGm(page);
	await page.goto('/admin');
	await page.getByRole('link', { name: /Import and export/ }).click();
	await expect(page).toHaveURL(/\/admin\/data$/);
	await expectNoHorizontalScroll(page);

	// Everything below changes campaign-wide data, so do it once, not per device size.
	test.skip(testInfo.project.name !== 'laptop');

	const exporting = page.getByRole('region', { name: 'Export a campaign' });
	await exporting.getByLabel('Include characters').check();
	const [file] = await Promise.all([
		page.waitForEvent('download'),
		exporting.getByRole('button', { name: 'Download JSON' }).click()
	]);
	expect(file.suggestedFilename()).toMatch(/^campaign-.*\.json$/);
	const doc = JSON.parse(await readFile(await file.path(), 'utf8')) as {
		campaign: object;
		characters?: unknown[];
	};
	expect(Array.isArray(doc.characters)).toBe(true);

	// Without switching to it: the other specs depend on the active campaign.
	const importing = page.getByRole('region', { name: 'Import a campaign' });
	const name = `Imported ${testInfo.retry}`;
	await importing.getByLabel('Export file (.json)').setInputFiles({
		name: 'preset.json',
		mimeType: 'application/json',
		buffer: Buffer.from(
			JSON.stringify({ ...doc, characters: [], images: {}, campaign: { ...doc.campaign, name } })
		)
	});
	await importing.getByRole('button', { name: 'Import campaign' }).click();
	await expect(importing.getByRole('status')).toContainText(`Imported “${name}”`);

	await importing.getByLabel('Export file (.json)').setInputFiles({
		name: 'broken.json',
		mimeType: 'application/json',
		buffer: Buffer.from('not json')
	});
	await importing.getByRole('button', { name: 'Import campaign' }).click();
	await expect(importing.getByRole('alert')).toContainText('not a Real-Life MMO export');

	const csv = page.getByRole('region', { name: 'Item list (CSV)' });
	await csv.getByLabel('Item list (.csv)').setInputFiles({
		name: 'items.csv',
		mimeType: 'text/csv',
		buffer: Buffer.from(`name;description\nImported Lantern ${testInfo.retry};Bright\n`)
	});
	await csv.getByRole('button', { name: 'Import items' }).click();
	await expect(csv.getByRole('status')).toContainText('1 added');

	const [list] = await Promise.all([
		page.waitForEvent('download'),
		csv.getByRole('link', { name: 'Download CSV' }).click()
	]);
	expect(await readFile(await list.path(), 'utf8')).toContain('Imported Lantern');
});
