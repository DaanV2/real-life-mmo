import { formFail, requireCampaign } from '#lib/server/actions.ts';
import { CURRENCY_PRESETS, parseCurrency } from '#lib/domain/currency/currency.ts';
import type { InventoryError } from '#lib/domain/inventory/inventory.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	addPreset,
	createCurrency,
	deleteCurrency,
	listCurrencies,
	updateCurrency
} from '#lib/server/currencies.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	currencies: listCurrencies(requireCampaign(locals).id),
	presets: CURRENCY_PRESETS.map((preset) => preset.key)
});

type Outcome = { ok: true } | { ok: false; error: InventoryError };

function done(action: string, currencyId: string | null, result: Outcome) {
	return result.ok ? { action, success: true } : formFail(result.error, { action, currencyId });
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
		return done('create', null, createCurrency(requireCampaign(locals).id, parsed.value));
	},

	update: async ({ request, locals }) => {
		const data = await request.formData();
		const currencyId = formString(data, 'currency_id');
		const parsed = parseForm(data);
		if (!parsed.ok) return done('update', currencyId, parsed);
		return done(
			'update',
			currencyId,
			updateCurrency(requireCampaign(locals).id, currencyId, parsed.value)
		);
	},

	delete: async ({ request, locals }) => {
		const currencyId = formString(await request.formData(), 'currency_id');
		return done('delete', currencyId, deleteCurrency(requireCampaign(locals).id, currencyId));
	},

	preset: async ({ request, locals }) => {
		const preset = formString(await request.formData(), 'preset');
		return done('preset', null, addPreset(requireCampaign(locals).id, preset));
	}
};
