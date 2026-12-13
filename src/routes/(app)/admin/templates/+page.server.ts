import { formFail } from '#lib/server/actions.ts';
import { formString } from '#lib/server/credentials.ts';
import { deleteCustomTemplate, listCustomTemplates } from '#lib/server/templates.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = () => ({
	templates: listCustomTemplates().map((t) => ({
		id: t.id,
		name: typeof t.name === 'string' ? t.name : t.id,
		attributes: t.attributes.length,
		resources: t.resources.length
	}))
});

export const actions: Actions = {
	delete: async ({ request }) => {
		const id = formString(await request.formData(), 'template_id');
		const result = deleteCustomTemplate(id);
		if (result === 'in_use') return formFail('in_use', { templateId: id });
		if (result === 'missing') return formFail('missing', { templateId: id });
		return { success: true };
	}
};
