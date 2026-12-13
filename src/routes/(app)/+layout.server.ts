import { redirect } from '@sveltejs/kit';
import { CHAT_DEPENDENCY } from '#lib/platform/events.ts';
import { countUnread } from '#lib/server/chat.ts';
import { getCharacter } from '#lib/server/characters.ts';
import type { LayoutServerLoad } from './$types';

// Players finish the creation wizard before they can use the rest of the app.
export const load: LayoutServerLoad = ({ locals, depends }) => {
	depends(CHAT_DEPENDENCY);
	if (locals.user?.role === 'player' && !getCharacter(locals.user.id)?.completedAt) {
		redirect(303, '/create');
	}
	// Unread chat messages, shown as a badge on the Chat tab.
	const unreadChat =
		locals.user && locals.campaign ? countUnread(locals.campaign.id, locals.user.id) : 0;
	return { unreadChat };
};
