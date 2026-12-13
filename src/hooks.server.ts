import { error, redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { HOST, ORIGIN, PORT } from '$app/env/private';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { FORBIDDEN, guard } from '#lib/domain/auth/guards.ts';
import { runMigrations } from '#lib/server/db/index.ts';
import {
	SESSION_COOKIE,
	clearSessionCookie,
	countUsers,
	setSessionCookie,
	validateSessionToken
} from '#lib/server/auth.ts';
import { getActiveCampaign } from '#lib/server/campaigns.ts';
import { isCrossSiteRequest } from '#lib/server/csrf.ts';
import { logLanUrls } from '#lib/server/lan.ts';
import { THEME_COOKIE, parseTheme, themeAttribute } from '#lib/platform/theme.ts';

export const init: ServerInit = async () => {
	if (building) return;
	runMigrations();
	// In dev, Vite prints its own URLs (use `npm run dev -- --host` for LAN access).
	if (!dev) await logLanUrls(PORT, HOST);
};

const handleCsrf: Handle = ({ event, resolve }) => {
	if (isCrossSiteRequest(event.request, ORIGIN)) {
		return new Response('Cross-site form submission forbidden', { status: 403 });
	}
	return resolve(event);
};

const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		return resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
						// Light/dark preference, rendered on the server so the page never flashes.
						.replace('%rlmmo.theme%', themeAttribute(parseTheme(event.cookies.get(THEME_COOKIE))))
			}
		);
	});

const handleSession: Handle = ({ event, resolve }) => {
	event.locals.user = null;
	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		const result = validateSessionToken(token, event.locals.campaign?.id ?? null);
		if (result) {
			event.locals.user = result.user;
			if (result.renewed) setSessionCookie(event.cookies, token, result.expiresAt);
		} else {
			clearSessionCookie(event.cookies);
		}
	}
	return resolve(event);
};

const handleCampaign: Handle = ({ event, resolve }) => {
	event.locals.campaign = getActiveCampaign() ?? null;
	return resolve(event);
};

const handleGuards: Handle = ({ event, resolve }) => {
	const target = guard({
		pathname: event.url.pathname,
		hasUsers: countUsers() > 0,
		role: event.locals.user?.role ?? null
	});
	if (target === FORBIDDEN) error(403, 'Forbidden');
	if (target && target !== event.url.pathname) redirect(303, target);
	return resolve(event);
};

export const handle: Handle = sequence(
	handleCsrf,
	handleParaglide,
	handleCampaign,
	handleSession,
	handleGuards
);
