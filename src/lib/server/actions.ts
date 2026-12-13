// Helpers shared by +page.server.ts / +server.ts files: who may call, which campaign, and the shape
// of a failed form action. Route guards (domain/auth/guards.ts) decide which *routes* a role reaches;
// these check the *action* being run.
import { error, fail } from '@sveltejs/kit';
import type { Campaign } from './db/schema';
import type { SessionUser } from './auth';

type Locals = { user: SessionUser | null; campaign: Campaign | null };

/** The active campaign, or a 404 when the GM has not created one yet. */
export function requireCampaign(locals: Locals): Campaign {
	if (!locals.campaign) error(404, 'No active campaign');
	return locals.campaign;
}

/** The signed-in GM, or a 403. */
export function requireGm(locals: Locals): SessionUser {
	if (locals.user?.role !== 'gm') error(403, 'GM only');
	return locals.user;
}

/** A player with an active campaign, or a 403. */
export function requirePlayer(locals: Locals): { user: SessionUser; campaign: Campaign } {
	if (locals.user?.role !== 'player' || !locals.campaign) error(403, 'Players only');
	return { user: locals.user, campaign: locals.campaign };
}

/**
 * A failed form action: `{ ...fields, error }` with `status` (400 by default). `fields` are echoed
 * back so the form can show what was typed. Literal types are kept, so no `as const` is needed.
 */
export function formFail<const E extends string, const F extends object = Record<never, never>>(
	errorCode: E,
	fields?: F,
	status = 400
) {
	return fail(status, { ...fields, error: errorCode } as F & { error: E });
}
