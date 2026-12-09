import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => {
	// Only public campaign fields: the invite code stays on the admin page.
	const campaign = locals.campaign && {
		id: locals.campaign.id,
		name: locals.campaign.name,
		templateId: locals.campaign.templateId
	};
	return { user: locals.user, campaign };
};
