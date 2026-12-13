import { MAX_UPLOAD_MB } from '$app/env/private';
import { parseDocument } from '#lib/domain/transfer/document.ts';
import type { TransferError } from '#lib/domain/transfer/errors.ts';
import { parseItemsCsv } from '#lib/domain/transfer/items-csv.ts';
import { maxUploadBytes } from '#lib/domain/upload/upload-rules.ts';
import { err, ok, type Result } from '#lib/result.ts';
import { formFail, requireCampaign, requireGm } from '#lib/server/actions.ts';
import { listCampaigns } from '#lib/server/campaigns.ts';
import { importCampaign, importItems } from '#lib/server/transfer.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	campaigns: listCampaigns().map(({ id, name }) => ({ id, name })),
	activeId: locals.campaign?.id ?? null,
	maxMb: MAX_UPLOAD_MB
});

/** The text of the posted `file` field. */
async function readFile(data: FormData): Promise<Result<string, TransferError>> {
	const file = data.get('file');
	if (!(file instanceof File) || file.size === 0) return err({ code: 'data_file' });
	if (file.size > maxUploadBytes(MAX_UPLOAD_MB)) {
		return err({ code: 'data_too_large', max: MAX_UPLOAD_MB });
	}
	return ok(await file.text());
}

export const actions: Actions = {
	campaign: async ({ request, locals }) => {
		requireGm(locals);
		const data = await request.formData();
		const echo = { action: 'campaign' as const };
		const failed = (problem: TransferError) => formFail(problem.code, { ...echo, problem });

		const file = await readFile(data);
		if (!file.ok) return failed(file.error);
		const parsed = parseDocument(file.value);
		if (!parsed.ok) {
			const { code, where } = parsed.error;
			return failed(
				code === 'invalid' ? { code: 'data_invalid', where } : { code: `data_${code}` }
			);
		}

		const summary = await importCampaign(parsed.value, {
			characters: data.get('characters') === 'on',
			// Without an active campaign the new one always becomes active.
			activate: !locals.campaign || data.get('activate') === 'on'
		});
		return { ...echo, summary };
	},

	items: async ({ request, locals }) => {
		requireGm(locals);
		const campaign = requireCampaign(locals);
		const data = await request.formData();
		const echo = { action: 'items' as const };
		const failed = (problem: TransferError) => formFail(problem.code, { ...echo, problem });

		const file = await readFile(data);
		if (!file.ok) return failed(file.error);
		const parsed = parseItemsCsv(file.value);
		if (!parsed.ok) {
			const { code, row } = parsed.error;
			return failed(
				code === 'header' ? { code: 'data_csv_header' } : { code: 'data_csv_row', row }
			);
		}
		const counts = importItems(campaign.id, parsed.value, {
			update: data.get('update') === 'on'
		});
		return { ...echo, counts };
	}
};
