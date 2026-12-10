import { error, fail } from '@sveltejs/kit';
import { CURRENCY_PRESETS, parseCurrency } from '#lib/currency.ts';
import type { InventoryError } from '#lib/inventory.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	addPreset,
	createCurrency,
	deleteCurrency,
	listCurrencies,
	updateCurrency
} from '#lib/server/currencies.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
function activeCampaignId(locals: App.Locals): string {
	if (!locals.campaign) error(404, 'No active campaign');
	return locals.campaign.id;
}

export const load: PageServerLoad = ({ locals }) => ({
	currencies: listCurrencies(activeCampaignId(locals)),
	presets: CURRENCY_PRESETS.map((preset) => preset.key)
});

type Outcome = { ok: true } | { ok: false; error: InventoryError };

function done(action: string, currencyId: string | null, result: Outcome) {
	return result.ok
		? { action, success: true }
		: fail(400, { action, currencyId, error: result.error });
}

function parseForm(data: FormData) {
	return parseCurrency(
		formString(data, 'name'),
		formString(data, 'abbreviation'),
		formString(data, 'value')
	);
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const parsed = parseForm(await request.formData());
		if (!parsed.ok) return done('create', null, parsed);
		return done('create', null, createCurrency(activeCampaignId(locals), parsed.value));
	},

	update: async ({ request, locals }) => {
		const data = await request.formData();
		const currencyId = formString(data, 'currency_id');
		const parsed = parseForm(data);
		if (!parsed.ok) return done('update', currencyId, parsed);
		return done(
			'update',
			currencyId,
			updateCurrency(activeCampaignId(locals), currencyId, parsed.value)
		);
	},

	delete: async ({ request, locals }) => {
		const currencyId = formString(await request.formData(), 'currency_id');
		return done('delete', currencyId, deleteCurrency(activeCampaignId(locals), currencyId));
	},

	preset: async ({ request, locals }) => {
		const preset = formString(await request.formData(), 'preset');
		return done('preset', null, addPreset(activeCampaignId(locals), preset));
	}
};
