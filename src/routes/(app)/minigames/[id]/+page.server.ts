import { error } from '@sveltejs/kit';
import { parseMinigameResult } from '#lib/domain/minigame/minigame.ts';
import { isMinigameKind } from '#lib/domain/minigame/registry.ts';
import { MINIGAME_DEPENDENCY } from '#lib/platform/events.ts';
import { formFail, requirePlayer } from '#lib/server/actions.ts';
import { formString } from '#lib/server/credentials.ts';
import { finishMinigame, getPlayerMinigame } from '#lib/server/minigames.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, depends }) => {
	depends(MINIGAME_DEPENDENCY);
	const { user, campaign } = requirePlayer(locals);
	const game = getPlayerMinigame(campaign.id, user.id, params.id);
	if (!game || !isMinigameKind(game.kind)) error(404, 'Minigame not found');
	return {
		game: {
			id: game.id,
			kind: game.kind,
			params: game.params,
			seed: game.seed,
			status: game.status,
			score: game.score
		}
	};
};

export const actions: Actions = {
	// The result comes from the player's browser: the server checks who and when, not how well.
	finish: async ({ request, locals, params }) => {
		const { user, campaign } = requirePlayer(locals);
		const data = await request.formData();
		const result = parseMinigameResult(formString(data, 'outcome'), formString(data, 'score'));
		if (!result.ok) return formFail(result.error);
		const saved = finishMinigame(campaign.id, user.id, params.id, result.value);
		return saved.ok ? { success: true } : formFail(saved.error);
	}
};
