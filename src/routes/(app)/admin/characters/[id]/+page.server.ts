import { error, fail } from '@sveltejs/kit';
import { parseEffect, parseSheetEdit } from '#lib/domain/character/character.ts';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	adjustCharacterResource,
	findEditableCharacter,
	updateCharacterSheet
} from '#lib/server/characters.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import {
	applyEffect,
	listCharacterEffects,
	listEffectNames,
	removeEffect
} from '#lib/server/effects.ts';
import type { Actions, PageServerLoad } from './$types';

/** The GM can only edit finished player characters of the active campaign. */
function target(locals: App.Locals, id: string) {
	const campaign = locals.campaign;
	const template = campaign && findTemplate(campaign.templateId);
	const found = campaign && findEditableCharacter(campaign.id, id);
	if (!campaign || !template || !found) error(404, 'Character not found');
	return { campaign, template, ...found };
}

export const load: PageServerLoad = ({ locals, params, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const { campaign, template, user, character } = target(locals, params.id);
	return {
		template,
		name: user.displayName,
		character: {
			species: character.species,
			className: character.className,
			level: character.level,
			attributes: character.attributes,
			resources: character.resources,
			stats: character.stats
		},
		effects: listCharacterEffects(user.id),
		effectNames: listEffectNames(campaign.id)
	};
};

export const actions: Actions = {
	save: async ({ request, locals, params }) => {
		const { campaign, template, user } = target(locals, params.id);
		const result = parseSheetEdit(template, await request.formData());
		if (!result.ok) return fail(400, { action: 'save' as const, errors: result.errors });
		updateCharacterSheet(campaign.id, user.id, result.value);
		return { action: 'save' as const, success: true };
	},

	adjust: async ({ request, locals, params }) => {
		const { campaign, template, user, character } = target(locals, params.id);
		const data = await request.formData();
		const key = formString(data, 'resource');
		const delta = formString(data, 'delta') === '-1' ? -1 : 1;
		if (!template.resources.some((r) => r.key === key) || !character.resources[key]) {
			return fail(400, { action: 'adjust' as const, errors: {} });
		}
		adjustCharacterResource(campaign.id, user.id, key, delta);
		return { action: 'adjust' as const, success: true };
	},

	applyEffect: async ({ request, locals, params }) => {
		const { campaign, user } = target(locals, params.id);
		const result = parseEffect(await request.formData());
		if (!result.ok) return fail(400, { action: 'applyEffect' as const, effectError: result.error });
		applyEffect(campaign.id, user.id, result.value);
		return { action: 'applyEffect' as const, success: true };
	},

	removeEffect: async ({ request, locals, params }) => {
		const { campaign, user } = target(locals, params.id);
		const id = formString(await request.formData(), 'effect_id');
		if (!removeEffect(campaign.id, user.id, id)) {
			return fail(404, { action: 'removeEffect' as const, effectError: 'required' as const });
		}
		return { action: 'removeEffect' as const, success: true };
	}
};
