// Scene form rules. Pure so they can be unit tested.

import type { Result } from '#lib/result.ts';

export const SCENE_TITLE_MAX = 80;
export const SCENE_DESCRIPTION_MAX = 1000;

export interface SceneInput {
	title: string;
	description: string;
}

export type SceneError = 'scene_title' | 'scene_description';

/** Trims and validates the text fields of a scene. */
export function cleanScene(raw: {
	title: string;
	description: string;
}): Result<SceneInput, SceneError> {
	const title = raw.title.trim().replace(/\s+/g, ' ');
	if (title.length === 0 || title.length > SCENE_TITLE_MAX) {
		return { ok: false, error: 'scene_title' };
	}
	const description = raw.description.trim();
	if (description.length > SCENE_DESCRIPTION_MAX) return { ok: false, error: 'scene_description' };
	return { ok: true, value: { title, description } };
}
