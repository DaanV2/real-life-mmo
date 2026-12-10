import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formString } from '#lib/server/credentials.ts';
import { createCustomTemplate } from '#lib/server/templates.ts';
import { blankTemplateInput, parseTemplatePayload } from '#lib/templates/custom.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = () => ({ initial: blankTemplateInput() });

export const actions: Actions = {
	save: async ({ request }) => {
		const result = parseTemplatePayload(formString(await request.formData(), 'payload'));
		if (!result.ok) return fail(400, { error: result.error });
		createCustomTemplate(result.value);
		redirect(303, resolve('/(app)/admin/templates'));
	}
};
