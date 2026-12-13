import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formFail } from '#lib/server/actions.ts';
import { listBackgrounds, readSceneForm } from '#lib/server/scene-form.ts';
import { getScene, setActiveScene, updateScene } from '#lib/server/scenes.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = async ({ locals, params }) => {
	const scene = locals.campaign ? getScene(locals.campaign.id, params.id) : undefined;
	if (!scene) error(404, 'Scene not found');
	return {
		scene: {
			id: scene.id,
			title: scene.title,
			description: scene.description ?? '',
			background: scene.background ?? ''
		},
		live: locals.campaign?.activeSceneId === scene.id,
		backgrounds: await listBackgrounds()
	};
};

export const actions: Actions = {
	update: async (event) => save(event, false),
	// Saves the scene and puts it on the TV in one go.
	updateAndShow: async (event) => save(event, true)
};

async function save(
	{ request, locals, params }: { request: Request; locals: App.Locals; params: { id: string } },
	show: boolean
) {
	const { parsed, background, echo } = readSceneForm(await request.formData());
	const campaignId = locals.campaign?.id;
	if (!campaignId) return formFail('no_campaign', echo);
	if (!parsed.ok) return formFail(parsed.error, echo);
	if (!updateScene(campaignId, params.id, parsed.value, background)) {
		return formFail('scene_missing', echo, 404);
	}
	if (show) setActiveScene(campaignId, params.id);
	redirect(303, resolve('/(app)/admin/scenes'));
}
