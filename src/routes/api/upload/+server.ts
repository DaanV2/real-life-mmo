import { error, json } from '@sveltejs/kit';
import { MAX_UPLOAD_MB } from '$app/env/private';
import { canUpload, isSharedCategory, maxUploadBytes } from '#lib/domain/upload/upload-rules.ts';
import { saveImage, uploadUrl } from '#lib/server/uploads.ts';
import type { RequestHandler } from './$types';

// One file per request, so the browser can show progress per file and a single oversized image
// doesn't fail the whole batch. Portraits of a character go through /api/portrait instead
// (they are tied to the sheet); this endpoint is for the upload page.
export const POST: RequestHandler = async ({ request, locals }) => {
	const user = locals.user;
	if (!user) error(401, 'Sign in first');

	const form = await request.formData();
	const category = form.get('category');
	if (
		typeof category !== 'string' ||
		!canUpload(user.role, category) ||
		!isSharedCategory(category)
	) {
		error(403, 'You cannot upload to this category');
	}
	const file = form.get('file');
	if (!(file instanceof File)) error(400, 'Missing file');
	if (file.size > maxUploadBytes(MAX_UPLOAD_MB)) error(413, 'File is too large');

	const saved = await saveImage(category, new Uint8Array(await file.arrayBuffer()), 'u');
	if (!saved) error(415, 'Only PNG, JPEG, WebP or GIF images are supported');
	return json({ name: saved.name, url: uploadUrl(category, saved.name) });
};
