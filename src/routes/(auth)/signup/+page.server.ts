import { fail, redirect } from '@sveltejs/kit';
import { createUser, findUserByUsername, signIn } from '#lib/server/auth.ts';
import { readCredentials } from '#lib/server/credentials.ts';
import type { Actions } from './$types';

// Open player sign-up. Invite codes / approval and the character wizard come in milestone 2.
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const result = readCredentials(await request.formData(), { confirm: true });
		if (!result.ok) return fail(400, { error: result.error, username: result.username });

		const { username, password } = result.value;
		if (findUserByUsername(username)) {
			return fail(409, { error: 'username_taken' as const, username });
		}

		const user = await createUser(username, password, 'player');
		signIn(cookies, user.id);
		redirect(303, '/character');
	}
};
