import { error, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formString } from '#lib/server/credentials.ts';
import { getCustomTemplate, updateCustomTemplate } from '#lib/server/templates.ts';
import { parseTemplatePayload, templateToInput } from '#lib/templates/custom.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = ({ params }) => {
	const template = getCustomTemplate(params.id);
	if (!template) error(404, 'Template not found');
	return { initial: templateToInput(template) };
};

export const actions: Actions = {
	save: async ({ request, params }) => {
		const result = parseTemplatePayload(formString(await request.formData(), 'payload'));
		if (!result.ok) return fail(400, { error: result.error });
		if (!updateCustomTemplate(params.id, result.value)) {
			return fail(404, { error: 'missing' as const });
		}
		redirect(303, resolve('/(app)/admin/templates'));
	}
};
