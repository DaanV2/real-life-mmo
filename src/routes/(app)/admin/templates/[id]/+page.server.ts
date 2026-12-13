import { formFail } from '#lib/server/actions.ts';
import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { formString } from '#lib/server/credentials.ts';
import { getCustomTemplate, updateCustomTemplate } from '#lib/server/templates.ts';
import { parseTemplatePayload, templateToInput } from '#lib/domain/template/custom.ts';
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
		if (!result.ok) return formFail(result.error);
		if (!updateCustomTemplate(params.id, result.value)) {
			return formFail('missing', undefined, 404);
		}
		redirect(303, resolve('/(app)/admin/templates'));
	}
};
