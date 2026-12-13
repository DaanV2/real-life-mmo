import { cleanScene } from '#lib/domain/scene/scene.ts';
import { formString } from './credentials';
import { listUploads, uploadUrl } from './uploads';

/** The uploaded backgrounds the scene form can pick from, with the URL its preview shows. */
export async function listBackgrounds() {
	return (await listUploads('backgrounds')).map((file) => ({
		name: file.name,
		url: uploadUrl('backgrounds', file.name)
	}));
}

/** Reads the scene form: the cleaned text fields, the picked background and the raw fields to echo. */
export function readSceneForm(data: FormData) {
	const title = formString(data, 'title');
	const description = formString(data, 'description');
	const background = formString(data, 'background');
	return {
		parsed: cleanScene({ title, description }),
		background: background || null,
		echo: { title, description, background }
	};
}
