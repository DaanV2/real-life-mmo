import { formFail, requirePlayer } from '#lib/server/actions.ts';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { parseAmount } from '#lib/domain/currency/currency.ts';
import { parseQuantity, type InventoryError } from '#lib/domain/inventory/inventory.ts';
import { getCoins, listCurrencies } from '#lib/server/currencies.ts';
import { formString } from '#lib/server/credentials.ts';
import { listInventory } from '#lib/server/items.ts';
import {
	acceptTrade,
	cancelTrade,
	getRecentTrade,
	getTradeView,
	listTradePartners,
	setCoinOffer,
	setItemOffer,
	setLocked,
	startTrade
} from '#lib/server/trades.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const user = locals.user!;
	if (user.role !== 'player' || !locals.campaign) return { trade: null, active: false as const };

	const trade = getTradeView(user.id);
	return {
		active: true as const,
		trade,
		partners: trade ? [] : listTradePartners(locals.campaign.id, user.id),
		recent: trade ? null : getRecentTrade(user.id),
		inventory: listInventory(user.id),
		coins: getCoins(user.id),
		currencies: listCurrencies(locals.campaign.id)
	};
};

function done(action: string, result: { ok: true } | { ok: false; error: InventoryError }) {
	return result.ok ? { action, success: true } : formFail(result.error, { action });
}

export const actions: Actions = {
	start: async ({ request, locals }) => {
		const { user, campaign } = requirePlayer(locals);
		const userId = user.id;
		const campaignId = campaign.id;
		const partnerId = formString(await request.formData(), 'partner_id');
		return done('start', startTrade(campaignId, userId, partnerId));
	},

	offer: async ({ request, locals }) => {
		const userId = requirePlayer(locals).user.id;
		const data = await request.formData();
		const quantity = parseQuantity(formString(data, 'quantity'), 0);
		if (!quantity.ok) return formFail(quantity.error, { action: 'offer' });
		return done('offer', setItemOffer(userId, formString(data, 'item_id'), quantity.value));
	},

	offerCoin: async ({ request, locals }) => {
		const userId = requirePlayer(locals).user.id;
		const data = await request.formData();
		const amount = parseAmount(formString(data, 'amount'));
		if (!amount.ok) return formFail(amount.error, { action: 'offerCoin' });
		return done('offerCoin', setCoinOffer(userId, formString(data, 'currency_id'), amount.value));
	},

	lock: ({ locals }) => done('lock', setLocked(requirePlayer(locals).user.id, true)),
	unlock: ({ locals }) => done('unlock', setLocked(requirePlayer(locals).user.id, false)),
	accept: ({ locals }) => done('accept', acceptTrade(requirePlayer(locals).user.id)),
	cancel: ({ locals }) => done('cancel', cancelTrade(requirePlayer(locals).user.id))
};
