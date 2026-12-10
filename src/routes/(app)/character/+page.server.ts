import { error, fail } from '@sveltejs/kit';
import { parseEffect, withTemplateDefaults } from '#lib/character.ts';
import { CHARACTER_DEPENDENCY } from '#lib/events.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	applyEffect,
	listCharacterEffects,
	listEffectNames,
	removeEffect
} from '#lib/server/effects.ts';
import { getCharacter } from '#lib/server/characters.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

// The GM has no character of their own; they see a pointer to the admin page instead.
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const user = locals.user!;
	const character = user.role === 'player' ? getCharacter(user.id) : undefined;
	const template = locals.campaign ? findTemplate(locals.campaign.templateId) : undefined;
	if (!character || !template) return { sheet: null };
	const filled = withTemplateDefaults(template, character);

	return {
		sheet: {
			name: user.displayName,
			portrait: character.portrait ? uploadUrl('portraits', character.portrait) : null,
			species: character.species,
			className: character.className,
			level: character.level,
			attributes: filled.attributes,
			resources: filled.resources,
			stats: filled.stats,
			abilities: character.abilities,
			effects: listCharacterEffects(user.id)
		},
		template,
		effectNames: locals.campaign ? listEffectNames(locals.campaign.id) : []
	};
};

/** Players put status effects on (and take them off) their own character; the GM uses admin. */
function player(locals: App.Locals) {
	if (locals.user?.role !== 'player' || !locals.campaign) error(403, 'Players only');
	return { userId: locals.user.id, campaignId: locals.campaign.id };
}

export const actions: Actions = {
	applyEffect: async ({ request, locals }) => {
		const { userId, campaignId } = player(locals);
		const result = parseEffect(await request.formData());
		if (!result.ok) return fail(400, { action: 'applyEffect' as const, effectError: result.error });
		applyEffect(campaignId, userId, result.value, true);
		return { action: 'applyEffect' as const, success: true };
	},

	removeEffect: async ({ request, locals }) => {
		const { userId, campaignId } = player(locals);
		const id = formString(await request.formData(), 'effect_id');
		if (!removeEffect(campaignId, userId, id)) {
			return fail(404, { action: 'removeEffect' as const, effectError: 'required' as const });
		}
		return { action: 'removeEffect' as const, success: true };
	}
};
