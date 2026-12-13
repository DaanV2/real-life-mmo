import { redirect } from '@sveltejs/kit';
import { homeFor } from '#lib/domain/auth/guards.ts';
import type { PageServerLoad } from './$types';

// `/` has no page of its own: send people to their role's home screen.
export const load: PageServerLoad = ({ locals }) => {
	redirect(303, locals.user ? homeFor(locals.user.role) : '/login');
};
