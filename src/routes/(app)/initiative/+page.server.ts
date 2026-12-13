import { formFail, requireCampaign, requireGm } from '#lib/server/actions.ts';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import {
	cleanCombatantName,
	isInitiativeMode,
	parseInitiative,
	type CombatError
} from '#lib/domain/combat/initiative.ts';
import {
	addCombatant,
	adjustFear,
	advanceRound,
	advanceTurn,
	endEncounter,
	getCombatState,
	giveSpotlight,
	listAddableCharacters,
	moveCombatant,
	removeCombatant,
	setInitiative,
	spotlightNextInQueue,
	startEncounter
} from '#lib/server/combat.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import { formString } from '#lib/server/credentials.ts';
import type { Actions, PageServerLoad } from './$types';

// Everyone in the campaign can read the order; only the GM can change it (checked per action).
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const campaign = locals.campaign;
	const isGm = locals.user?.role === 'gm';
	const state = campaign ? getCombatState(campaign.id) : null;
	return {
		isGm,
		userId: locals.user?.id ?? '',
		state,
		defaultMode: (campaign ? findTemplate(campaign.templateId)?.initiative : null) ?? 'ordered',
		addable: isGm && campaign && state?.active ? listAddableCharacters(campaign.id) : []
	};
};

/** The GM running the fight, and the campaign it is in. */
function gmCampaign(locals: App.Locals): string {
	requireGm(locals);
	return requireCampaign(locals).id;
}

const invalid = (code: CombatError = 'combat_invalid') => formFail(code);

/** Wraps a boolean server call: false means the fight changed under the GM's feet. */
function done(ok: boolean) {
	return ok ? { success: true } : invalid();
}

export const actions: Actions = {
	start: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		const mode = formString(await request.formData(), 'mode');
		if (!isInitiativeMode(mode)) return invalid();
		startEncounter(campaignId, mode);
		return { success: true };
	},

	end: ({ locals }) => done(endEncounter(gmCampaign(locals))),

	next: ({ locals }) => done(advanceTurn(gmCampaign(locals))),

	round: ({ locals }) => done(advanceRound(gmCampaign(locals))),

	add: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		const data = await request.formData();
		const initiative = parseInitiative(formString(data, 'initiative'));
		if (initiative === null) return invalid('combat_initiative');
		const userId = formString(data, 'userId');
		if (userId) return done(addCombatant(campaignId, { userId }, initiative));
		const npcName = cleanCombatantName(formString(data, 'name'));
		if (!npcName) return invalid('combat_name');
		return done(addCombatant(campaignId, { npcName }, initiative));
	},

	remove: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		return done(removeCombatant(campaignId, formString(await request.formData(), 'id')));
	},

	initiative: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		const data = await request.formData();
		const initiative = parseInitiative(formString(data, 'initiative'));
		if (initiative === null) return invalid('combat_initiative');
		return done(setInitiative(campaignId, formString(data, 'id'), initiative));
	},

	move: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		const data = await request.formData();
		const direction = formString(data, 'direction') === 'up' ? -1 : 1;
		return done(moveCombatant(campaignId, formString(data, 'id'), direction));
	},

	spotlight: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		return done(giveSpotlight(campaignId, formString(await request.formData(), 'id')));
	},

	queue: ({ locals }) => done(spotlightNextInQueue(gmCampaign(locals))),

	fear: async ({ request, locals }) => {
		const campaignId = gmCampaign(locals);
		const delta = formString(await request.formData(), 'delta') === '-1' ? -1 : 1;
		return done(adjustFear(campaignId, delta));
	}
};
