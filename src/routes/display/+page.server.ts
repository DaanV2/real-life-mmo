import { PORT } from '$app/env/private';
import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { joinBase, joinUrl, type QrSvg } from '#lib/platform/qr.ts';
import { findTemplate, hiddenTvPanels } from '#lib/server/campaigns.ts';
import { getCombatState } from '#lib/server/combat.ts';
import { getLanUrls } from '#lib/server/lan.ts';
import { listParty } from '#lib/server/party.ts';
import { qrSvg } from '#lib/server/qr.ts';
import { getActiveScene } from '#lib/server/scenes.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { PageServerLoad } from './$types';

// Reachable by the GM and the TV account (route guard in hooks.server.ts).
export const load: PageServerLoad = ({ locals, depends, url }) => {
	depends(CHARACTER_DEPENDENCY);
	const campaign = locals.campaign;
	const scene = campaign ? getActiveScene(campaign) : undefined;

	// Players scan this to open the sign-up page with the invite code filled in. Not shown when
	// sign-up is closed (the link would lead nowhere) or the GM hid it.
	let join: { url: string; code: string; svg: QrSvg } | null = null;
	const hidden = campaign ? hiddenTvPanels(campaign.id) : [];
	if (campaign && campaign.signupMode !== 'closed' && !hidden.includes('qr')) {
		const link = joinUrl(joinBase(url.origin, getLanUrls(PORT)), campaign.inviteCode);
		join = { url: link, code: campaign.inviteCode, svg: qrSvg(link) };
	}

	return {
		campaignName: campaign?.name ?? null,
		template: campaign ? (findTemplate(campaign.templateId) ?? null) : null,
		party: campaign ? listParty(campaign.id) : [],
		combat: campaign ? getCombatState(campaign.id) : null,
		join,
		hidden,
		scene: scene
			? {
					title: scene.title,
					description: scene.description,
					background: scene.background ? uploadUrl('backgrounds', scene.background) : null
				}
			: null
	};
};
