import { formFail } from '#lib/server/actions.ts';
import { redirect } from '@sveltejs/kit';
import { homeFor } from '#lib/domain/auth/guards.ts';
import { findLoginUser, signIn, verifyPassword } from '#lib/server/auth.ts';
import { formString } from '#lib/server/credentials.ts';
import type { Actions } from './$types';

// One name field for everyone: players enter their character name, staff their username.
export const actions: Actions = {
	default: async ({ request, cookies, locals }) => {
		const data = await request.formData();
		const name = formString(data, 'name');
		const password = formString(data, 'password');

		const user = name && password ? findLoginUser(name, locals.campaign?.id ?? null) : undefined;
		const valid = user ? await verifyPassword(user.passwordHash, password) : false;
		if (!user || !valid) {
			return formFail('invalid_credentials', { name });
		}

		signIn(cookies, user.id);
		redirect(303, homeFor(user.role));
	}
};
