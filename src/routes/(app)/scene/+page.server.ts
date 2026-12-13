import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { getActiveScene } from '#lib/server/scenes.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const scene = locals.campaign ? getActiveScene(locals.campaign) : undefined;
	return {
		isGm: locals.user?.role === 'gm',
		scene: scene
			? {
					title: scene.title,
					description: scene.description,
					background: scene.background ? uploadUrl('backgrounds', scene.background) : null
				}
			: null
	};
};
