import { formFail } from '#lib/server/actions.ts';
import { error } from '@sveltejs/kit';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { parseAmount } from '#lib/domain/currency/currency.ts';
import { parseQuantity, type InventoryError } from '#lib/domain/inventory/inventory.ts';
import { getCoins, listCurrencies, setCoin } from '#lib/server/currencies.ts';
import { findEditableCharacter } from '#lib/server/characters.ts';
import { formString } from '#lib/server/credentials.ts';
import { findItem, giveItem, listInventory, listItems, takeItem } from '#lib/server/items.ts';
import type { Actions, PageServerLoad } from './$types';

/** The GM can only edit finished player characters of the active campaign. */
function target(locals: App.Locals, id: string) {
	const campaign = locals.campaign;
	const found = campaign && findEditableCharacter(campaign.id, id);
	if (!campaign || !found) error(404, 'Character not found');
	return { campaign, user: found.user };
}

export const load: PageServerLoad = ({ locals, params, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const { campaign, user } = target(locals, params.id);
	return {
		name: user.displayName,
		inventory: listInventory(user.id),
		coins: getCoins(user.id),
		currencies: listCurrencies(campaign.id),
		library: listItems(campaign.id).map(({ id, name }) => ({ id, name }))
	};
};

const failure = (action: string, code: InventoryError) => formFail(code, { action });

export const actions: Actions = {
	give: async ({ request, locals, params }) => {
		const { campaign, user } = target(locals, params.id);
		const data = await request.formData();
		const quantity = parseQuantity(formString(data, 'quantity'));
		if (!quantity.ok) return failure('give', quantity.error);
		const item = findItem(campaign.id, formString(data, 'item_id'));
		if (!item) return failure('give', 'item_missing');
		const result = giveItem(campaign.id, user.id, item.id, quantity.value);
		return result.ok ? { action: 'give', success: true } : failure('give', result.error);
	},

	take: async ({ request, locals, params }) => {
		const { campaign, user } = target(locals, params.id);
		const data = await request.formData();
		const quantity = parseQuantity(formString(data, 'quantity'));
		if (!quantity.ok) return failure('take', quantity.error);
		const result = takeItem(campaign.id, user.id, formString(data, 'item_id'), quantity.value);
		return result.ok ? { action: 'take', success: true } : failure('take', result.error);
	},

	coin: async ({ request, locals, params }) => {
		const { campaign, user } = target(locals, params.id);
		const data = await request.formData();
		const amount = parseAmount(formString(data, 'amount'));
		if (!amount.ok) return failure('coin', amount.error);
		const result = setCoin(campaign.id, user.id, formString(data, 'currency_id'), amount.value);
		return result.ok ? { action: 'coin', success: true } : failure('coin', result.error);
	}
};
