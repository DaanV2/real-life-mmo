import { THEME_COOKIE, parseTheme } from '#lib/platform/theme.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, cookies }) => {
	// Only public campaign fields: the invite code stays on the admin page.
	const campaign = locals.campaign && {
		id: locals.campaign.id,
		name: locals.campaign.name,
		templateId: locals.campaign.templateId
	};
	return { user: locals.user, campaign, theme: parseTheme(cookies.get(THEME_COOKIE)) };
};
