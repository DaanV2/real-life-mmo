import { formFail } from '#lib/server/actions.ts';
import { isTvPanel } from '#lib/domain/scene/tv-panels.ts';
import { getCampaign, hiddenTvPanels, setTvPanelHidden } from '#lib/server/campaigns.ts';
import { formString } from '#lib/server/credentials.ts';
import { emit } from '#lib/server/events.ts';
import { listScenes, setActiveScene } from '#lib/server/scenes.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = ({ locals }) => {
	const campaign = locals.campaign;
	return {
		campaignId: campaign?.id ?? null,
		activeSceneId: campaign?.activeSceneId ?? null,
		hiddenPanels: campaign ? hiddenTvPanels(campaign.id) : [],
		scenes: campaign
			? listScenes(campaign.id).map((scene) => ({
					id: scene.id,
					title: scene.title,
					backgroundUrl: scene.background ? uploadUrl('backgrounds', scene.background) : null
				}))
			: []
	};
};

export const actions: Actions = {
	// An empty id takes the current scene off screen.
	activate: async ({ request, locals }) => {
		const id = formString(await request.formData(), 'id');
		if (!locals.campaign || !setActiveScene(locals.campaign.id, id || null)) {
			return formFail('scene_missing', { action: 'activate' }, 404);
		}
		return { action: 'activate' as const, success: true };
	},

	// Hides or shows one part of the TV board.
	tvPanel: async ({ request }) => {
		const data = await request.formData();
		const campaign = getCampaign(formString(data, 'campaign_id'));
		if (!campaign) {
			return formFail('campaign_missing', { action: 'tvPanel' }, 404);
		}
		const panel = formString(data, 'panel');
		if (!isTvPanel(panel)) return formFail('tv_panel_invalid', { action: 'tvPanel' });
		setTvPanelHidden(campaign.id, panel, data.get('hidden') === '1');
		emit({ type: 'scene.changed', campaignId: campaign.id, userId: '' });
		return { action: 'tvPanel' as const, success: true };
	}
};
