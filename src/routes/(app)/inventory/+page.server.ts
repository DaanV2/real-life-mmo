import { error, fail } from '@sveltejs/kit';
import { CHARACTER_DEPENDENCY } from '#lib/events.ts';
import { formString } from '#lib/server/credentials.ts';
import { getGold, listInventory, setEquipped } from '#lib/server/items.ts';
import type { Actions, PageServerLoad } from './$types';

// The GM has no inventory of their own; they see a pointer to the admin page instead.
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const user = locals.user!;
	if (user.role !== 'player') return { inventory: null };
	return { inventory: { items: listInventory(user.id), gold: getGold(user.id) } };
};

export const actions: Actions = {
	// Owners mark their own stacks as worn or wielded; it is a label, not a game rule.
	equip: async ({ request, locals }) => {
		if (locals.user?.role !== 'player' || !locals.campaign) error(403, 'Players only');
		const data = await request.formData();
		const result = setEquipped(
			locals.campaign.id,
			locals.user.id,
			formString(data, 'item_id'),
			formString(data, 'equipped') === 'true'
		);
		return result.ok ? { success: true } : fail(400, { error: result.error });
	}
};
