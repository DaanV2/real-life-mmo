import { fail } from '@sveltejs/kit';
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
		if (result === 'in_use') return fail(400, { templateId: id, error: 'in_use' as const });
		if (result === 'missing') return fail(400, { templateId: id, error: 'missing' as const });
		return { success: true };
	}
};
