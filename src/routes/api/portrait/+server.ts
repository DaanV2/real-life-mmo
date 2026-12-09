import { error, json } from '@sveltejs/kit';
import { MAX_UPLOAD_MB } from '$app/env/private';
import { setPortrait } from '#lib/server/characters.ts';
import { deleteUpload, saveImage, uploadUrl } from '#lib/server/uploads.ts';
import type { RequestHandler } from './$types';

// Portrait upload for the signed-in character. The browser crops and resizes first
// (see PortraitCapture.svelte), so files are small; the size limit is a safety net.
export const POST: RequestHandler = async ({ request, locals }) => {
	const user = locals.user;
	if (user?.role !== 'player') error(403, 'Only characters have portraits');

	const file = (await request.formData()).get('portrait');
	if (!(file instanceof File)) error(400, 'Missing portrait file');
	if (file.size > MAX_UPLOAD_MB * 1024 * 1024) error(413, 'Portrait is too large');

	const saved = await saveImage('portraits', new Uint8Array(await file.arrayBuffer()), user.id);
	if (!saved) error(415, 'Portrait must be a PNG, JPEG, WebP or GIF image');

	const previous = setPortrait(user.id, saved.name);
	if (previous) await deleteUpload('portraits', previous);
	return json({ url: uploadUrl('portraits', saved.name) });
};
