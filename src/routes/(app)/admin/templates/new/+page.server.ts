import { formFail } from '#lib/server/actions.ts';
import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formString } from '#lib/server/credentials.ts';
import { createCustomTemplate } from '#lib/server/templates.ts';
import { blankTemplateInput, parseTemplatePayload } from '#lib/domain/template/custom.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = () => ({ initial: blankTemplateInput() });

export const actions: Actions = {
	save: async ({ request }) => {
		const result = parseTemplatePayload(formString(await request.formData(), 'payload'));
		if (!result.ok) return formFail(result.error);
		createCustomTemplate(result.value);
		redirect(303, resolve('/(app)/admin/templates'));
	}
};
