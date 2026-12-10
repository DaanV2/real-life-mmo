import { error, fail } from '@sveltejs/kit';
import { CHARACTER_DEPENDENCY } from '#lib/events.ts';
import { parseGold, parseQuantity, type InventoryError } from '#lib/inventory.ts';
import { formString } from '#lib/server/credentials.ts';
import { getGold, listInventory } from '#lib/server/items.ts';
import {
	acceptTrade,
	cancelTrade,
	getRecentTrade,
	getTradeView,
	listTradePartners,
	setGoldOffer,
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
		gold: getGold(user.id)
	};
};

/** Only players trade; the GM edits inventories from the admin pages instead. */
function player(locals: App.Locals) {
	if (locals.user?.role !== 'player' || !locals.campaign) error(403, 'Players only');
	return { userId: locals.user.id, campaignId: locals.campaign.id };
}

function done(action: string, result: { ok: true } | { ok: false; error: InventoryError }) {
	return result.ok ? { action, success: true } : fail(400, { action, error: result.error });
}

export const actions: Actions = {
	start: async ({ request, locals }) => {
		const { userId, campaignId } = player(locals);
		const partnerId = formString(await request.formData(), 'partner_id');
		return done('start', startTrade(campaignId, userId, partnerId));
	},

	offer: async ({ request, locals }) => {
		const { userId } = player(locals);
		const data = await request.formData();
		const quantity = parseQuantity(formString(data, 'quantity'), 0);
		if (!quantity.ok) return fail(400, { action: 'offer', error: quantity.error });
		return done('offer', setItemOffer(userId, formString(data, 'item_id'), quantity.value));
	},

	offerGold: async ({ request, locals }) => {
		const { userId } = player(locals);
		const gold = parseGold(formString(await request.formData(), 'gold'));
		if (!gold.ok) return fail(400, { action: 'offerGold', error: gold.error });
		return done('offerGold', setGoldOffer(userId, gold.value));
	},

	lock: ({ locals }) => done('lock', setLocked(player(locals).userId, true)),
	unlock: ({ locals }) => done('unlock', setLocked(player(locals).userId, false)),
	accept: ({ locals }) => done('accept', acceptTrade(player(locals).userId)),
	cancel: ({ locals }) => done('cancel', cancelTrade(player(locals).userId))
};
