import { redirect } from '@sveltejs/kit';
import { SESSION_COOKIE, clearSessionCookie, invalidateSession } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

// GET /logout only shows a confirmation; logging out is a POST so links/prefetch can't trigger it.
export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
};

export const actions: Actions = {
	default: ({ cookies }) => {
		const token = cookies.get(SESSION_COOKIE);
		if (token) invalidateSession(token);
		clearSessionCookie(cookies);
		redirect(303, '/login');
	}
};
