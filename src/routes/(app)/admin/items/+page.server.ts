import { error, fail } from '@sveltejs/kit';
import { parseItem, type InventoryError } from '#lib/inventory.ts';
import { formString } from '#lib/server/credentials.ts';
import { createItem, deleteItem, listItems, updateItem } from '#lib/server/items.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
function activeCampaignId(locals: App.Locals): string {
	if (!locals.campaign) error(404, 'No active campaign');
	return locals.campaign.id;
}

export const load: PageServerLoad = ({ locals }) => ({
	items: listItems(activeCampaignId(locals)).map(({ id, name, description }) => ({
		id,
		name,
		description
	}))
});

type Outcome = { ok: true } | { ok: false; error: InventoryError };

function done(action: string, itemId: string | null, result: Outcome) {
	return result.ok ? { action, success: true } : fail(400, { action, itemId, error: result.error });
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const campaignId = activeCampaignId(locals);
		const data = await request.formData();
		const name = formString(data, 'name');
		const description = formString(data, 'description');
		const parsed = parseItem(name, description);
		if (!parsed.ok)
			return fail(400, { action: 'create', itemId: null, error: parsed.error, name, description });
		const result = createItem(campaignId, parsed.value);
		return result.ok
			? { action: 'create', success: true }
			: fail(400, { action: 'create', itemId: null, error: result.error, name, description });
	},

	update: async ({ request, locals }) => {
		const campaignId = activeCampaignId(locals);
		const data = await request.formData();
		const itemId = formString(data, 'item_id');
		const parsed = parseItem(formString(data, 'name'), formString(data, 'description'));
		if (!parsed.ok) return fail(400, { action: 'update', itemId, error: parsed.error });
		return done('update', itemId, updateItem(campaignId, itemId, parsed.value));
	},

	delete: async ({ request, locals }) => {
		const campaignId = activeCampaignId(locals);
		const itemId = formString(await request.formData(), 'item_id');
		return done('delete', itemId, deleteItem(campaignId, itemId));
	}
};
