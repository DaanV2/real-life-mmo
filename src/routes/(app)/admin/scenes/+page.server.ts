import { formFail } from '#lib/server/actions.ts';
import { formString } from '#lib/server/credentials.ts';
import { deleteScene, listScenes, setActiveScene } from '#lib/server/scenes.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = ({ locals }) => {
	const campaign = locals.campaign;
	return {
		activeSceneId: campaign?.activeSceneId ?? null,
		scenes: campaign
			? listScenes(campaign.id).map((scene) => ({
					id: scene.id,
					title: scene.title,
					description: scene.description,
					backgroundUrl: scene.background ? uploadUrl('backgrounds', scene.background) : null
				}))
			: []
	};
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		const id = formString(await request.formData(), 'id');
		if (!locals.campaign || !deleteScene(locals.campaign.id, id)) {
			return formFail('scene_missing', { action: 'delete' }, 404);
		}
		return { action: 'delete' as const, success: true };
	},

	// An empty id takes the current scene off screen.
	activate: async ({ request, locals }) => {
		const id = formString(await request.formData(), 'id');
		if (!locals.campaign || !setActiveScene(locals.campaign.id, id || null)) {
			return formFail('scene_missing', { action: 'activate' }, 404);
		}
		return { action: 'activate' as const, success: true };
	}
};
