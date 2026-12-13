import { fail } from '@sveltejs/kit';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import { adjustCharacterResource, getCharacter } from '#lib/server/characters.ts';
import { getCombatState, toggleQueued } from '#lib/server/combat.ts';
import { formString } from '#lib/server/credentials.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const { user, campaign } = locals;
	const character = user?.role === 'player' ? getCharacter(user.id) : undefined;
	const template = campaign ? findTemplate(campaign.templateId) : undefined;
	return {
		isGm: user?.role === 'gm',
		userId: user?.id ?? '',
		state: campaign ? getCombatState(campaign.id) : null,
		template: template ?? null,
		resources: character?.resources ?? {},
		abilities: character?.abilities ?? []
	};
};

export const actions: Actions = {
	// Quick +/- on one of the player's own resources (spend Hope, mark Stress, use a slot).
	adjust: async ({ request, locals }) => {
		const { user, campaign } = locals;
		if (!user || user.role !== 'player' || !campaign) return fail(403, { error: true });
		const data = await request.formData();
		const key = formString(data, 'resource');
		const delta = formString(data, 'delta') === '-1' ? -1 : 1;
		const template = findTemplate(campaign.templateId);
		if (!template?.resources.some((r) => r.key === key)) return fail(400, { error: true });
		return adjustCharacterResource(campaign.id, user.id, key, delta)
			? { success: true }
			: fail(400, { error: true });
	},

	hand: ({ locals }) => {
		const { user, campaign } = locals;
		if (!user || user.role !== 'player' || !campaign) return fail(403, { error: true });
		return toggleQueued(campaign.id, user.id) ? { success: true } : fail(400, { error: true });
	}
};
