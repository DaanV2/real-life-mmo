import { redirect } from '@sveltejs/kit';
import { getCharacter } from '#lib/server/characters.ts';
import type { LayoutServerLoad } from './$types';

// Players finish the creation wizard before they can use the rest of the app.
export const load: LayoutServerLoad = ({ locals }) => {
	if (locals.user?.role === 'player' && !getCharacter(locals.user.id)?.completedAt) {
		redirect(303, '/create');
	}
};
