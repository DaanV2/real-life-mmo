import { describe, expect, it } from 'vitest';
import { navItemsFor, splitForPhone } from './nav';

describe('phone navigation', () => {
	it('keeps four tabs on the bottom bar and moves the rest under More', () => {
		for (const role of ['player', 'gm'] as const) {
			const items = navItemsFor(role);
			const { primary, more } = splitForPhone(items, role);
			expect(primary).toHaveLength(4);
			expect(primary.length + more.length).toBe(items.length);
		}
	});

	it('gives players their character first', () => {
		const { primary } = splitForPhone(navItemsFor('player'), 'player');
		expect(primary[0].href).toBe('/character');
	});
});
