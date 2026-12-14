import type { RouteId } from '$app/types';
import { m } from '#lib/paraglide/messages.js';
import type { GuardRole } from '#lib/domain/auth/guards.ts';
import type { IconName } from '#lib/components/icons.ts';

// Only the routes the nav links to: a type over every parameterless route would make the union
// handed to `resolve()` too large for TypeScript to check.
type NavRoute = Extract<
	RouteId,
	| '/(app)/character'
	| '/(app)/combat'
	| '/(app)/inventory'
	| '/(app)/trade'
	| '/(app)/chat'
	| '/(app)/initiative'
	| '/(app)/scene'
	| '/(app)/uploads'
	| '/(app)/admin'
	| '/(app)/admin/tv'
	| '/(app)/admin/scenes'
	| '/(app)/admin/minigames'
	| '/display'
>;

export interface NavItem {
	/** SvelteKit route ID, passed to `resolve()`. */
	route: NavRoute;
	/** URL pathname, used for the active state. */
	href: string;
	label: () => string;
	icon: IconName;
	roles: GuardRole[];
	/** GM-only tools, shown in their own group and in the admin colour. */
	admin?: boolean;
}

const PLAYER: GuardRole[] = ['player'];
const PLAYER_AND_GM: GuardRole[] = ['player', 'gm'];

// The GM has no character, backpack or trades of their own, so those pages are player-only in the
// nav. The GM gets the shared table pages plus the admin tools (reached from the Admin hub).
export const NAV_ITEMS: NavItem[] = [
	{
		route: '/(app)/character',
		href: '/character',
		label: m.nav_character,
		icon: 'character',
		roles: PLAYER
	},
	{ route: '/(app)/combat', href: '/combat', label: m.nav_combat, icon: 'combat', roles: PLAYER },
	{
		route: '/(app)/inventory',
		href: '/inventory',
		label: m.nav_inventory,
		icon: 'inventory',
		roles: PLAYER
	},
	{ route: '/(app)/trade', href: '/trade', label: m.nav_trade, icon: 'trade', roles: PLAYER },
	{ route: '/(app)/chat', href: '/chat', label: m.nav_chat, icon: 'chat', roles: PLAYER_AND_GM },
	{
		route: '/(app)/initiative',
		href: '/initiative',
		label: m.nav_initiative,
		icon: 'initiative',
		roles: PLAYER_AND_GM
	},
	{
		route: '/(app)/scene',
		href: '/scene',
		label: m.nav_scene,
		icon: 'scene',
		roles: PLAYER
	},
	{
		route: '/(app)/uploads',
		href: '/uploads',
		label: m.nav_uploads,
		icon: 'upload',
		roles: PLAYER_AND_GM
	},
	{
		route: '/(app)/admin',
		href: '/admin',
		label: m.nav_admin,
		icon: 'admin',
		roles: ['gm'],
		admin: true
	},
	{
		route: '/(app)/admin/tv',
		href: '/admin/tv',
		label: m.tv_title,
		icon: 'display',
		roles: ['gm'],
		admin: true
	},
	{
		route: '/(app)/admin/scenes',
		href: '/admin/scenes',
		label: m.admin_scenes,
		icon: 'scene',
		roles: ['gm'],
		admin: true
	},
	{
		route: '/(app)/admin/minigames',
		href: '/admin/minigames',
		label: m.nav_minigames,
		icon: 'minigame',
		roles: ['gm'],
		admin: true
	},
	{
		route: '/display',
		href: '/display',
		label: m.nav_display,
		icon: 'display',
		roles: ['gm'],
		admin: true
	}
];

export function navItemsFor(role: GuardRole): NavItem[] {
	return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function isActive(pathname: string, href: string): boolean {
	return pathname === href || pathname.startsWith(href + '/');
}

/** The item whose page is open: the longest match, so `/admin/tv` does not also light up `/admin`. */
export function activeHref(pathname: string, items: NavItem[]): string | undefined {
	return items
		.map((item) => item.href)
		.filter((href) => isActive(pathname, href))
		.sort((a, b) => b.length - a.length)[0];
}

/** Tabs that stay on the phone's bottom bar (or side rail); everything else goes under "More". */
const PHONE_TABS: Record<GuardRole, string[]> = {
	player: ['/character', '/combat', '/inventory', '/trade', '/chat'],
	gm: ['/admin', '/initiative', '/admin/scenes', '/chat'],
	display: []
};

export function splitForPhone(items: NavItem[], role: GuardRole) {
	const tabs = PHONE_TABS[role];
	return {
		primary: items.filter((item) => tabs.includes(item.href)),
		more: items.filter((item) => !tabs.includes(item.href))
	};
}
