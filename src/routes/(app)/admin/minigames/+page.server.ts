import { parseMinigameRequest } from '#lib/domain/minigame/registry.ts';
import { paramField } from '#lib/domain/minigame/params.ts';
import { MINIGAME_DEPENDENCY } from '#lib/platform/events.ts';
import { formFail, requireCampaign, requireGm } from '#lib/server/actions.ts';
import { listCampaignCharacters } from '#lib/server/characters.ts';
import { formString } from '#lib/server/credentials.ts';
import {
	cancelMinigame,
	dismissMinigame,
	listMinigames,
	sendMinigame
} from '#lib/server/minigames.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url, depends }) => {
	depends(MINIGAME_DEPENDENCY);
	const campaign = requireCampaign(locals);
	const players = listCampaignCharacters(campaign.id)
		.filter((player) => player.completed)
		.map((player) => ({ id: player.userId, name: player.name }));
	// `?to=<player id>` (from the GM's chat with a player) opens the send form for that player.
	const to = url.searchParams.get('to');
	return {
		players,
		games: listMinigames(campaign.id),
		sendTo: players.some((player) => player.id === to) ? to : null
	};
};

export const actions: Actions = {
	send: async ({ request, locals }) => {
		const gm = requireGm(locals);
		const campaign = requireCampaign(locals);
		const data = await request.formData();
		const playerId = formString(data, 'player_id');
		const kind = formString(data, 'kind');
		const parsed = parseMinigameRequest(kind, (key) => {
			const value = data.get(paramField(key));
			return typeof value === 'string' ? value : null;
		});
		if (!parsed.ok) return formFail(parsed.error, { action: 'send' });
		const sent = sendMinigame(campaign.id, gm.id, playerId, parsed.value.kind, parsed.value.params);
		return sent.ok ? { action: 'send', success: true } : formFail(sent.error, { action: 'send' });
	},

	cancel: async ({ request, locals }) => {
		requireGm(locals);
		const id = formString(await request.formData(), 'minigame_id');
		const result = cancelMinigame(requireCampaign(locals).id, id);
		return result.ok
			? { action: 'cancel', success: true }
			: formFail(result.error, { action: 'cancel' });
	},

	// Posted from the result notices in the app shell, on any page.
	dismiss: async ({ request, locals }) => {
		requireGm(locals);
		const id = formString(await request.formData(), 'minigame_id');
		const result = dismissMinigame(requireCampaign(locals).id, id);
		return result.ok
			? { action: 'dismiss', success: true }
			: formFail(result.error, { action: 'dismiss' });
	}
};
