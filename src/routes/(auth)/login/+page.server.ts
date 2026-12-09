import { fail, redirect } from '@sveltejs/kit';
import { homeFor } from '#lib/guards.ts';
import { findUserByUsername, signIn, verifyPassword } from '#lib/server/auth.ts';
import { formString } from '#lib/server/credentials.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const username = formString(data, 'username');
		const password = formString(data, 'password');

		const user = username && password ? findUserByUsername(username) : undefined;
		const valid = user ? await verifyPassword(user.passwordHash, password) : false;
		if (!user || !valid) {
			return fail(400, { error: 'invalid_credentials' as const, username });
		}

		signIn(cookies, user.id);
		redirect(303, homeFor(user.role));
	}
};
