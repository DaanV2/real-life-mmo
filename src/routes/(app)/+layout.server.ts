import { redirect } from '@sveltejs/kit';
import { CHAT_DEPENDENCY, MINIGAME_DEPENDENCY } from '#lib/platform/events.ts';
import { countUnread } from '#lib/server/chat.ts';
import { getCharacter } from '#lib/server/characters.ts';
import { listPendingFor, listUnseenResults } from '#lib/server/minigames.ts';
import type { LayoutServerLoad } from './$types';

// Players finish the creation wizard before they can use the rest of the app.
export const load: LayoutServerLoad = ({ locals, depends }) => {
	depends(CHAT_DEPENDENCY);
	depends(MINIGAME_DEPENDENCY);
	if (locals.user?.role === 'player' && !getCharacter(locals.user.id)?.completedAt) {
		redirect(303, '/create');
	}
	const { user, campaign } = locals;
	// Unread chat messages, shown as a badge on the Chat tab.
	const unreadChat = user && campaign ? countUnread(campaign.id, user.id) : 0;
	// Minigame notices in the shell: a player's waiting games, and the results the GM has not
	// dismissed yet. Loaded here (not sent with the event) so they survive a reconnect.
	const minigameNotices =
		!user || !campaign
			? []
			: user.role === 'player'
				? listPendingFor(campaign.id, user.id)
				: user.role === 'gm'
					? listUnseenResults(campaign.id)
					: [];
	return {
		unreadChat,
		minigameNotices: minigameNotices.map((game) => ({
			id: game.id,
			kind: game.kind,
			status: game.status,
			score: game.score,
			playerName: game.playerName
		}))
	};
};
