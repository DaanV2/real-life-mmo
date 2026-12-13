import { fail } from '@sveltejs/kit';
import { MAX_UPLOAD_MB } from '$app/env/private';
import {
	canDeleteUpload,
	isSharedCategory,
	uploadCategoriesFor
} from '#lib/domain/upload/upload-rules.ts';
import { formString } from '#lib/server/credentials.ts';
import { clearEffectIcon, listEffectLibrary, setEffectIcon } from '#lib/server/effects.ts';
import { clearItemIcon } from '#lib/server/items.ts';
import { getCharacter } from '#lib/server/characters.ts';
import { clearBackground } from '#lib/server/scenes.ts';
import {
	deleteUpload,
	isSafeFileName,
	isUploadCategory,
	listUploads,
	uploadUrl
} from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	const categories = uploadCategoriesFor(user.role);
	if (user.role === 'player') {
		const portrait = getCharacter(user.id)?.portrait;
		return {
			role: 'player' as const,
			maxMb: MAX_UPLOAD_MB,
			categories,
			groups: [],
			effects: [],
			portrait: portrait ? uploadUrl('portraits', portrait) : null
		};
	}
	const groups = await Promise.all(
		categories.map(async (category) => ({ category, files: await listUploads(category) }))
	);
	return {
		role: 'gm' as const,
		maxMb: MAX_UPLOAD_MB,
		categories,
		groups,
		effects: locals.campaign ? listEffectLibrary(locals.campaign.id) : [],
		portrait: null
	};
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		if (!locals.user || !canDeleteUpload(locals.user.role)) return fail(403);
		const data = await request.formData();
		const category = formString(data, 'category');
		const file = formString(data, 'file');
		if (!isUploadCategory(category) || !isSharedCategory(category) || !isSafeFileName(file)) {
			return fail(400);
		}
		await deleteUpload(category, file);
		// Nothing may keep pointing at a file that is gone.
		if (category === 'backgrounds' && locals.campaign) clearBackground(locals.campaign.id, file);
		if (category === 'status-icons') clearEffectIcon(file);
		if (category === 'item-icons' && locals.campaign) clearItemIcon(locals.campaign.id, file);
		return { success: true };
	},

	assignIcon: async ({ request, locals }) => {
		if (locals.user?.role !== 'gm' || !locals.campaign) return fail(403);
		const data = await request.formData();
		const file = formString(data, 'file');
		const effectId = formString(data, 'effect_id');
		if (!isSafeFileName(file) || !setEffectIcon(locals.campaign.id, effectId, file)) {
			return fail(400);
		}
		return { success: true };
	}
};
