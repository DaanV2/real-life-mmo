import { describe, expect, it } from 'vitest';
import { activeHref, isActive, navItemsFor, splitForPhone } from './nav';

describe('phone navigation', () => {
	it('keeps the main pages on the bar and moves the rest under More', () => {
		for (const role of ['player', 'gm'] as const) {
			const items = navItemsFor(role);
			const { primary, more } = splitForPhone(items, role);
			expect(primary.length).toBeGreaterThanOrEqual(4);
			expect(primary.length).toBeLessThanOrEqual(5);
			expect(primary.length + more.length).toBe(items.length);
		}
	});

	it('gives players their character first', () => {
		const { primary } = splitForPhone(navItemsFor('player'), 'player');
		expect(primary[0].href).toBe('/character');
	});
});

describe('active item', () => {
	it('prefers the longest match, so a sub-page tool does not also light up its parent', () => {
		const items = navItemsFor('gm');
		expect(activeHref('/admin/tv', items)).toBe('/admin/tv');
		expect(activeHref('/admin/scenes/new', items)).toBe('/admin/scenes');
		expect(activeHref('/admin/items', items)).toBe('/admin');
		expect(activeHref('/nowhere', items)).toBeUndefined();
	});
});

describe('role based navigation', () => {
	it('shows players no admin pages and the GM no character pages', () => {
		const player = navItemsFor('player').map((item) => item.href);
		const gm = navItemsFor('gm').map((item) => item.href);
		expect(player).not.toContain('/admin');
		expect(player).not.toContain('/display');
		for (const href of ['/character', '/combat', '/inventory', '/trade']) {
			expect(player).toContain(href);
			expect(gm).not.toContain(href);
		}
	});

	it('marks exactly the GM tools as admin items', () => {
		expect(navItemsFor('player').some((item) => item.admin)).toBe(false);
		expect(
			navItemsFor('gm')
				.filter((item) => item.admin)
				.map((item) => item.href)
		).toEqual(['/admin', '/admin/tv', '/admin/scenes', '/admin/minigames', '/display']);
	});

	it('matches a page and its sub-pages as active', () => {
		expect(isActive('/admin/items', '/admin')).toBe(true);
		expect(isActive('/administer', '/admin')).toBe(false);
	});
});
