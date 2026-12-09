import { fail, redirect } from '@sveltejs/kit';
import { countUsers, createUser, signIn } from '#lib/server/auth.ts';
import { readCredentials } from '#lib/server/credentials.ts';
import type { Actions } from './$types';

// The route guard in hooks.server.ts only lets requests through while no users exist.
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const result = readCredentials(await request.formData(), { confirm: true });
		if (!result.ok) return fail(400, { error: result.error, username: result.username });

		// Re-check inside the action to avoid a race between two first-run submissions.
		if (countUsers() > 0) return fail(409, { error: 'setup_done' as const, username: '' });

		const user = await createUser(result.value.username, result.value.password, 'gm');
		signIn(cookies, user.id);
		redirect(303, '/admin');
	}
};
