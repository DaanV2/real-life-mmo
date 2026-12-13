import { formFail, requirePlayer } from '#lib/server/actions.ts';
import { parseAmount } from '#lib/domain/currency/currency.ts';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import {
	parseItem,
	parseItemIcon,
	parseQuantity,
	type InventoryError,
	type ItemInput
} from '#lib/domain/inventory/inventory.ts';
import { getCoins, listCurrencies, setCoin } from '#lib/server/currencies.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	createItem,
	deleteItem,
	findItem,
	giveItem,
	listInventory,
	listItems,
	setEquipped,
	setQuantity,
	updateItem
} from '#lib/server/items.ts';
import { listUploads } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

// The GM has no inventory of their own; they see a pointer to the admin page instead.
export const load: PageServerLoad = async ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const user = locals.user!;
	if (user.role !== 'player' || !locals.campaign) return { inventory: null };
	return {
		inventory: {
			items: listInventory(user.id),
			coins: getCoins(user.id),
			currencies: listCurrencies(locals.campaign.id),
			library: listItems(locals.campaign.id).map(({ id, name }) => ({ id, name })),
			icons: await listUploads('item-icons')
		}
	};
};

type Outcome = { ok: true } | { ok: false; error: InventoryError };

function done(action: string, result: Outcome, itemId: string | null = null) {
	return result.ok ? { action, success: true } : formFail(result.error, { action, itemId });
}

/** Name, description and the chosen icon (which must be an uploaded item icon). */
async function parseItemForm(
	data: FormData
): Promise<{ ok: true; value: ItemInput } | { ok: false; error: InventoryError }> {
	const parsed = parseItem(formString(data, 'name'), formString(data, 'description'));
	if (!parsed.ok) return parsed;
	const available = (await listUploads('item-icons')).map((file) => file.name);
	const icon = parseItemIcon(formString(data, 'icon'), available);
	if (!icon.ok) return icon;
	return { ok: true, value: { ...parsed.value, icon: icon.value } };
}

export const actions: Actions = {
	// Owners mark their own stacks as worn or wielded; it is a label, not a game rule.
	equip: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const data = await request.formData();
		const result = setEquipped(
			campaignId,
			userId,
			formString(data, 'item_id'),
			formString(data, 'equipped') === 'true'
		);
		return result.ok
			? { action: 'equip', success: true }
			: formFail(result.error, { action: 'equip', itemId: null });
	},

	// A brand-new item goes into the shared library and into the creator's backpack.
	create: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const data = await request.formData();
		const name = formString(data, 'name');
		const description = formString(data, 'description');
		const retry = (code: InventoryError) =>
			formFail(code, { action: 'create', itemId: null, name, description });
		const quantity = parseQuantity(formString(data, 'quantity') || '1');
		if (!quantity.ok) return retry(quantity.error);
		const parsed = await parseItemForm(data);
		if (!parsed.ok) return retry(parsed.error);
		const created = createItem(campaignId, parsed.value, userId);
		if (!created.ok) return retry(created.error);
		return done('create', giveItem(campaignId, userId, created.id, quantity.value));
	},

	// Pick an existing library item and put some in the backpack.
	add: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const data = await request.formData();
		const quantity = parseQuantity(formString(data, 'quantity') || '1');
		if (!quantity.ok) return done('add', quantity);
		const item = findItem(campaignId, formString(data, 'item_id'));
		if (!item) return done('add', { ok: false, error: 'item_missing' });
		return done('add', giveItem(campaignId, userId, item.id, quantity.value));
	},

	// Sets the stack size; 0 removes the item from the backpack (the library keeps it).
	quantity: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const data = await request.formData();
		const itemId = formString(data, 'item_id');
		const quantity = parseQuantity(formString(data, 'quantity'), 0);
		if (!quantity.ok) return done('quantity', quantity, itemId);
		return done('quantity', setQuantity(campaignId, userId, itemId, quantity.value), itemId);
	},

	// Only the player who made an item may change it, and only while nobody else holds it.
	update: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const data = await request.formData();
		const itemId = formString(data, 'item_id');
		const parsed = await parseItemForm(data);
		if (!parsed.ok) return done('update', parsed, itemId);
		return done('update', updateItem(campaignId, itemId, parsed.value, userId), itemId);
	},

	delete: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const itemId = formString(await request.formData(), 'item_id');
		return done('delete', deleteItem(campaignId, itemId, userId), itemId);
	},

	// Players keep their own purse, like the rest of the backpack.
	coin: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const data = await request.formData();
		const amount = parseAmount(formString(data, 'amount'));
		if (!amount.ok) return done('coin', amount);
		return done('coin', setCoin(campaignId, userId, formString(data, 'currency_id'), amount.value));
	}
};
