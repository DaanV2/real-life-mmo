import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formFail } from '#lib/server/actions.ts';
import { listBackgrounds, readSceneForm } from '#lib/server/scene-form.ts';
import { createScene, setActiveScene } from '#lib/server/scenes.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = async () => ({ backgrounds: await listBackgrounds() });

export const actions: Actions = {
	create: async ({ request, locals }) => save(request, locals.campaign?.id, false),
	// Saves the scene and puts it on the TV in one go.
	createAndShow: async ({ request, locals }) => save(request, locals.campaign?.id, true)
};

async function save(request: Request, campaignId: string | undefined, show: boolean) {
	const { parsed, background, echo } = readSceneForm(await request.formData());
	if (!campaignId) return formFail('no_campaign', echo);
	if (!parsed.ok) return formFail(parsed.error, echo);
	const scene = createScene(campaignId, parsed.value, background);
	if (show) setActiveScene(campaignId, scene.id);
	redirect(303, resolve('/(app)/admin/scenes'));
}
