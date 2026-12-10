import { error, fail } from '@sveltejs/kit';
import { parseItem, parseItemIcon, type InventoryError, type ItemInput } from '#lib/inventory.ts';
import { formString } from '#lib/server/credentials.ts';
import { createItem, deleteItem, listItems, updateItem } from '#lib/server/items.ts';
import { listUploads, uploadUrl } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
function activeCampaignId(locals: App.Locals): string {
	if (!locals.campaign) error(404, 'No active campaign');
	return locals.campaign.id;
}

export const load: PageServerLoad = async ({ locals }) => ({
	items: listItems(activeCampaignId(locals)).map(({ id, name, description, icon }) => ({
		id,
		name,
		description,
		icon,
		iconUrl: icon ? uploadUrl('item-icons', icon) : null
	})),
	icons: await listUploads('item-icons')
});

type Outcome = { ok: true } | { ok: false; error: InventoryError };

function done(action: string, itemId: string | null, result: Outcome) {
	return result.ok ? { action, success: true } : fail(400, { action, itemId, error: result.error });
}

/** Name, description and the chosen icon (which must be an uploaded item icon). */
async function parseForm(data: FormData): Promise<
	| { ok: true; value: ItemInput }
	| {
			ok: false;
			error: InventoryError;
	  }
> {
	const parsed = parseItem(formString(data, 'name'), formString(data, 'description'));
	if (!parsed.ok) return parsed;
	const available = (await listUploads('item-icons')).map((file) => file.name);
	const icon = parseItemIcon(formString(data, 'icon'), available);
	if (!icon.ok) return icon;
	return { ok: true, value: { ...parsed.value, icon: icon.value } };
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const campaignId = activeCampaignId(locals);
		const data = await request.formData();
		const name = formString(data, 'name');
		const description = formString(data, 'description');
		const parsed = await parseForm(data);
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
		const parsed = await parseForm(data);
		if (!parsed.ok) return fail(400, { action: 'update', itemId, error: parsed.error });
		return done('update', itemId, updateItem(campaignId, itemId, parsed.value));
	},

	delete: async ({ request, locals }) => {
		const campaignId = activeCampaignId(locals);
		const itemId = formString(await request.formData(), 'item_id');
		return done('delete', itemId, deleteItem(campaignId, itemId));
	}
};
