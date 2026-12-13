import { formFail } from '#lib/server/actions.ts';
import { cleanScene } from '#lib/domain/scene/scene.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	createScene,
	deleteScene,
	listScenes,
	setActiveScene,
	updateScene
} from '#lib/server/scenes.ts';
import { listUploads, uploadUrl } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = async ({ locals }) => {
	const campaign = locals.campaign;
	const backgrounds = await listUploads('backgrounds');
	return {
		activeSceneId: campaign?.activeSceneId ?? null,
		backgrounds,
		scenes: campaign
			? listScenes(campaign.id).map((scene) => ({
					id: scene.id,
					title: scene.title,
					description: scene.description,
					background: scene.background,
					backgroundUrl: scene.background ? uploadUrl('backgrounds', scene.background) : null
				}))
			: []
	};
};

function readScene(data: FormData) {
	const background = formString(data, 'background');
	return {
		parsed: cleanScene({
			title: formString(data, 'title'),
			description: formString(data, 'description')
		}),
		background: background || null
	};
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		if (!locals.campaign) return formFail('no_campaign', { action: 'create' });
		const { parsed, background } = readScene(await request.formData());
		if (!parsed.ok) return formFail(parsed.error, { action: 'create' });
		createScene(locals.campaign.id, parsed.value, background);
		return { action: 'create' as const, success: true };
	},

	update: async ({ request, locals }) => {
		const data = await request.formData();
		const id = formString(data, 'id');
		if (!locals.campaign) return formFail('no_campaign', { action: 'update', id });
		const { parsed, background } = readScene(data);
		if (!parsed.ok) return formFail(parsed.error, { action: 'update', id });
		if (!updateScene(locals.campaign.id, id, parsed.value, background)) {
			return formFail('scene_missing', { action: 'update', id }, 404);
		}
		return { action: 'update' as const, id, success: true };
	},

	delete: async ({ request, locals }) => {
		const id = formString(await request.formData(), 'id');
		if (!locals.campaign || !deleteScene(locals.campaign.id, id)) {
			return formFail('scene_missing', { action: 'delete', id }, 404);
		}
		return { action: 'delete' as const, success: true };
	},

	// An empty id takes the current scene off screen.
	activate: async ({ request, locals }) => {
		const id = formString(await request.formData(), 'id');
		if (!locals.campaign || !setActiveScene(locals.campaign.id, id || null)) {
			return formFail('scene_missing', { action: 'activate', id }, 404);
		}
		return { action: 'activate' as const, success: true };
	}
};
