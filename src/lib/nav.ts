import type { RouteId } from '$app/types';
import { m } from '#lib/paraglide/messages.js';
import type { GuardRole } from '#lib/guards.ts';
import type { IconName } from '#lib/components/icons.ts';

export interface NavItem {
	/** SvelteKit route ID without parameters, passed to `resolve()`. */
	route: Exclude<RouteId, `${string}[${string}`>;
	/** URL pathname, used for the active state. */
	href: string;
	label: () => string;
	icon: IconName;
	roles: GuardRole[];
}

const PLAYER_AND_GM: GuardRole[] = ['player', 'gm'];

export const NAV_ITEMS: NavItem[] = [
	{
		route: '/(app)/character',
		href: '/character',
		label: m.nav_character,
		icon: 'character',
		roles: PLAYER_AND_GM
	},
	{
		route: '/(app)/combat',
		href: '/combat',
		label: m.nav_combat,
		icon: 'combat',
		roles: PLAYER_AND_GM
	},
	{
		route: '/(app)/inventory',
		href: '/inventory',
		label: m.nav_inventory,
		icon: 'inventory',
		roles: PLAYER_AND_GM
	},
	{
		route: '/(app)/trade',
		href: '/trade',
		label: m.nav_trade,
		icon: 'trade',
		roles: PLAYER_AND_GM
	},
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
		roles: PLAYER_AND_GM
	},
	{
		route: '/(app)/uploads',
		href: '/uploads',
		label: m.nav_uploads,
		icon: 'upload',
		roles: PLAYER_AND_GM
	},
	{ route: '/(app)/admin', href: '/admin', label: m.nav_admin, icon: 'admin', roles: ['gm'] },
	{ route: '/display', href: '/display', label: m.nav_display, icon: 'display', roles: ['gm'] }
];

export function navItemsFor(role: GuardRole): NavItem[] {
	return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function isActive(pathname: string, href: string): boolean {
	return pathname === href || pathname.startsWith(href + '/');
}

/** Tabs that stay on the phone's bottom bar; everything else goes under "More". */
const PHONE_TABS: Record<GuardRole, string[]> = {
	player: ['/character', '/combat', '/inventory', '/chat'],
	gm: ['/admin', '/initiative', '/scene', '/chat'],
	display: []
};

export function splitForPhone(items: NavItem[], role: GuardRole) {
	const tabs = PHONE_TABS[role];
	return {
		primary: items.filter((item) => tabs.includes(item.href)),
		more: items.filter((item) => !tabs.includes(item.href))
	};
}
