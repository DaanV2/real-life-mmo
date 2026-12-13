import { error } from '@sveltejs/kit';
import { MIME_BY_EXT, type ImageType } from '#lib/domain/upload/image-type.ts';
import { isSafeFileName, isUploadCategory, readUpload } from '#lib/server/uploads.ts';
import type { RequestHandler } from './$types';

// Serves uploaded images to signed-in users (the route guard requires a session).
export const GET: RequestHandler = async ({ params }) => {
	if (!isUploadCategory(params.category) || !isSafeFileName(params.file)) error(404);
	const bytes = await readUpload(params.category, params.file);
	if (!bytes) error(404);

	const ext = params.file.split('.').pop() as ImageType['ext'];
	return new Response(new Uint8Array(bytes), {
		headers: {
			'content-type': MIME_BY_EXT[ext],
			// File names are random and never reused, so they can be cached for good.
			'cache-control': 'private, max-age=31536000, immutable',
			'x-content-type-options': 'nosniff'
		}
	});
};
