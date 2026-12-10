import { CHARACTER_DEPENDENCY } from '#lib/events.ts';
import { getGold, listInventory } from '#lib/server/items.ts';
import type { PageServerLoad } from './$types';

// The GM has no inventory of their own; they see a pointer to the admin page instead.
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const user = locals.user!;
	if (user.role !== 'player') return { inventory: null };
	return { inventory: { items: listInventory(user.id), gold: getGold(user.id) } };
};
