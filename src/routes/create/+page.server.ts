import { error, fail, redirect } from '@sveltejs/kit';
import { parseSheet } from '#lib/domain/character/character.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import { completeCharacter, getCharacter } from '#lib/server/characters.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { Actions, PageServerLoad } from './$types';

/** The template of the signed-in character's (active) campaign. */
function templateFor(locals: App.Locals) {
	const template = locals.campaign && findTemplate(locals.campaign.templateId);
	if (!template) error(500, 'The campaign uses an unknown rule template');
	return template;
}

// Character creation wizard. Only players reach this route (guard in hooks.server.ts).
export const load: PageServerLoad = ({ locals }) => {
	const character = getCharacter(locals.user!.id);
	if (character?.completedAt) redirect(303, '/character');
	return {
		template: templateFor(locals),
		portrait: character?.portrait ? uploadUrl('portraits', character.portrait) : null
	};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const result = parseSheet(templateFor(locals), await request.formData());
		if (!result.ok) return fail(400, { errors: result.errors });
		completeCharacter(locals.user!.id, result.value);
		redirect(303, '/character');
	}
};
