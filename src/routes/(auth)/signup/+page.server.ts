import { fail, redirect } from '@sveltejs/kit';
import { validateCharacterName, validatePassword } from '#lib/auth-rules.ts';
import { normalizeInviteCode } from '#lib/invite-code.ts';
import { NameTakenError, createCharacterUser, signIn } from '#lib/server/auth.ts';
import { formString } from '#lib/server/credentials.ts';
import type { Actions, PageServerLoad } from './$types';

// Players sign up as their character, in the active campaign. `?code=` comes from /join (TV QR).
export const load: PageServerLoad = ({ locals, url }) => {
	const campaign = locals.campaign;
	return {
		signupMode: campaign?.signupMode ?? null,
		code: url.searchParams.get('code') ?? ''
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, locals }) => {
		const data = await request.formData();
		const name = formString(data, 'name');
		const password = formString(data, 'password');
		const code = formString(data, 'code');
		const echo = { name, code };

		const campaign = locals.campaign;
		if (!campaign) return fail(409, { ...echo, error: 'no_campaign' as const });
		if (campaign.signupMode === 'closed') {
			return fail(403, { ...echo, error: 'signup_closed' as const });
		}
		if (campaign.signupMode === 'invite' && normalizeInviteCode(code) !== campaign.inviteCode) {
			return fail(403, { ...echo, error: 'invite_invalid' as const });
		}

		const nameError = validateCharacterName(name);
		if (nameError) return fail(400, { ...echo, error: nameError });
		const passwordError = validatePassword(password);
		if (passwordError) return fail(400, { ...echo, error: passwordError });
		if (password !== formString(data, 'password_confirm')) {
			return fail(400, { ...echo, error: 'password_mismatch' as const });
		}

		try {
			const user = await createCharacterUser(campaign.id, name, password);
			signIn(cookies, user.id);
		} catch (err) {
			if (err instanceof NameTakenError)
				return fail(409, { ...echo, error: 'name_taken' as const });
			throw err;
		}
		redirect(303, '/character');
	}
};
