import { error } from '@sveltejs/kit';
import { itemsToCsv } from '#lib/domain/transfer/items-csv.ts';
import { slugify } from '#lib/domain/template/custom.ts';
import { requireCampaign, requireGm } from '#lib/server/actions.ts';
import { listItems } from '#lib/server/items.ts';
import { exportCampaign } from '#lib/server/transfer.ts';
import type { RequestHandler } from './$types';

function download(body: string, type: string, name: string): Response {
	return new Response(body, {
		headers: {
			'content-type': `${type}; charset=utf-8`,
			'content-disposition': `attachment; filename="${name}"`,
			'cache-control': 'no-store'
		}
	});
}

/** `?type=items` is the active campaign's item list; otherwise a whole campaign as JSON. */
export const GET: RequestHandler = async ({ locals, url }) => {
	requireGm(locals);
	const today = new Date().toISOString().slice(0, 10);

	if (url.searchParams.get('type') === 'items') {
		const campaign = requireCampaign(locals);
		const name = `items-${slugify(campaign.name, 'campaign')}-${today}.csv`;
		return download(itemsToCsv(listItems(campaign.id)), 'text/csv', name);
	}

	const doc = await exportCampaign(url.searchParams.get('campaign') ?? '', {
		characters: url.searchParams.get('characters') === 'on',
		images: url.searchParams.get('images') === 'on'
	});
	if (!doc) error(404, 'No such campaign');
	const name = `campaign-${slugify(doc.campaign.name, 'campaign')}-${today}.json`;
	return download(JSON.stringify(doc, null, '\t'), 'application/json', name);
};
