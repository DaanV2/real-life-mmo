// Pure route-guard logic, used by hooks.server.ts and unit tested separately.

export type GuardRole = 'gm' | 'player' | 'display';

export interface GuardInput {
	pathname: string;
	hasUsers: boolean;
	role: GuardRole | null;
}

/** Routes reachable without a session. */
const PUBLIC_ROUTES = ['/login', '/signup', '/join', '/setup', '/logout'];
/** Routes restricted to specific roles (prefix match). */
const ROLE_ROUTES: Array<{ prefix: string; roles: GuardRole[] }> = [
	{ prefix: '/admin', roles: ['gm'] },
	{ prefix: '/create', roles: ['player'] },
	{ prefix: '/minigames', roles: ['player'] },
	{ prefix: '/display', roles: ['gm', 'display'] }
];

function matches(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(prefix + '/');
}

export function homeFor(role: GuardRole): string {
	if (role === 'gm') return '/admin';
	if (role === 'display') return '/display';
	return '/character';
}

/** Redirect target path, or FORBIDDEN (respond 403). */
export const FORBIDDEN = Symbol('forbidden');
export type GuardResult = string | typeof FORBIDDEN | null;

/**
 * Returns a redirect target, FORBIDDEN, or null when the request may proceed.
 */
export function guard({ pathname, hasUsers, role }: GuardInput): GuardResult {
	// First run: everything leads to /setup until the GM account exists.
	if (!hasUsers) return matches(pathname, '/setup') ? null : '/setup';
	if (matches(pathname, '/setup')) return role ? homeFor(role) : '/login';

	if (!role) {
		if (PUBLIC_ROUTES.some((p) => matches(pathname, p))) return null;
		return '/login';
	}

	const authPages = ['/login', '/signup', '/join'];
	if (pathname === '/' || authPages.some((p) => matches(pathname, p))) {
		return homeFor(role);
	}

	// The TV account only ever sees the display board.
	// It also loads the images and event stream the board needs (the /uploads page itself is not one).
	const displayAllowed =
		matches(pathname, '/display') ||
		matches(pathname, '/logout') ||
		matches(pathname, '/api/events') ||
		pathname.startsWith('/uploads/');
	if (role === 'display' && !displayAllowed) {
		return '/display';
	}

	const restricted = ROLE_ROUTES.find((r) => matches(pathname, r.prefix));
	if (restricted && !restricted.roles.includes(role)) return FORBIDDEN;
	return null;
}
