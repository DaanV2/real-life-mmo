import { formFail } from '#lib/server/actions.ts';
import { redirect } from '@sveltejs/kit';
import { validateCharacterName, validatePassword } from '#lib/domain/auth/auth-rules.ts';
import { normalizeInviteCode } from '#lib/domain/auth/invite-code.ts';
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
		if (!campaign) return formFail('no_campaign', { ...echo }, 409);
		if (campaign.signupMode === 'closed') {
			return formFail('signup_closed', { ...echo }, 403);
		}
		if (campaign.signupMode === 'invite' && normalizeInviteCode(code) !== campaign.inviteCode) {
			return formFail('invite_invalid', { ...echo }, 403);
		}

		const nameError = validateCharacterName(name);
		if (nameError) return formFail(nameError, { ...echo });
		const passwordError = validatePassword(password);
		if (passwordError) return formFail(passwordError, { ...echo });
		if (password !== formString(data, 'password_confirm')) {
			return formFail('password_mismatch', { ...echo });
		}

		try {
			const user = await createCharacterUser(campaign.id, name, password);
			signIn(cookies, user.id);
		} catch (err) {
			if (err instanceof NameTakenError) return formFail('name_taken', { ...echo }, 409);
			throw err;
		}
		redirect(303, '/create');
	}
};
