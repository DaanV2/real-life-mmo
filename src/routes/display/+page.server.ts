import { CHARACTER_DEPENDENCY } from '#lib/events.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import { getCombatState } from '#lib/server/combat.ts';
import { listParty } from '#lib/server/party.ts';
import { getActiveScene } from '#lib/server/scenes.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { PageServerLoad } from './$types';

// Reachable by the GM and the TV account (route guard in hooks.server.ts).
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const campaign = locals.campaign;
	const scene = campaign ? getActiveScene(campaign) : undefined;
	return {
		campaignName: campaign?.name ?? null,
		template: campaign ? (findTemplate(campaign.templateId) ?? null) : null,
		party: campaign ? listParty(campaign.id) : [],
		combat: campaign ? getCombatState(campaign.id) : null,
		scene: scene
			? {
					title: scene.title,
					description: scene.description,
					background: scene.background ? uploadUrl('backgrounds', scene.background) : null
				}
			: null
	};
};
