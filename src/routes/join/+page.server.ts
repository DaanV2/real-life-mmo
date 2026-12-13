import { redirect } from '@sveltejs/kit';
import { normalizeInviteCode } from '#lib/domain/auth/invite-code.ts';
import type { PageServerLoad } from './$types';

// Target of the TV's QR code: /join?code=ABC234 → sign-up with the code filled in.
// Signed-in users are sent home by the route guard before this runs.
export const load: PageServerLoad = ({ url }) => {
	const code = normalizeInviteCode(url.searchParams.get('code') ?? '');
	redirect(303, code ? `/signup?code=${encodeURIComponent(code)}` : '/signup');
};
