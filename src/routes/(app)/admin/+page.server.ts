import { formFail } from '#lib/server/actions.ts';
import { PORT } from '$app/env/private';
import { joinBase, type QrSvg } from '#lib/platform/qr.ts';
import { emit } from '#lib/server/events.ts';
import { getLanUrls } from '#lib/server/lan.ts';
import { qrSvg } from '#lib/server/qr.ts';
import { BUILTIN_TEMPLATES } from '#lib/domain/template/index.ts';
import {
	cleanCampaignName,
	createCampaign,
	findTemplate,
	getCampaign,
	hiddenTvPanels,
	listCampaigns,
	regenerateInviteCode,
	setActiveCampaign,
	setSignupMode,
	setTvPanelHidden
} from '#lib/server/campaigns.ts';
import { isTvPanel } from '#lib/domain/scene/tv-panels.ts';
import { listCampaignCharacters } from '#lib/server/characters.ts';
import { listCustomTemplates } from '#lib/server/templates.ts';
import { createUser, NameTakenError } from '#lib/server/auth.ts';
import { formString, readCredentials } from '#lib/server/credentials.ts';
import { SIGNUP_MODES, type SignupMode } from '#lib/server/db/schema.ts';
import type { Actions, PageServerLoad } from './$types';

// Only reachable by the GM (route guard in hooks.server.ts).
export const load: PageServerLoad = ({ locals, url }) => {
	// The address phones open: the LAN URL when the GM browses on the laptop itself.
	const lanUrls = getLanUrls(PORT);
	const base = joinBase(url.origin, lanUrls);
	const lan: { url: string; svg: QrSvg } = { url: base, svg: qrSvg(base) };
	return {
		lan,
		lanUrls,
		hiddenPanels: locals.campaign ? hiddenTvPanels(locals.campaign.id) : [],
		activeId: locals.campaign?.id ?? null,
		campaigns: listCampaigns(),
		characters: locals.campaign ? listCampaignCharacters(locals.campaign.id) : [],
		templates: [...BUILTIN_TEMPLATES, ...listCustomTemplates()].map((t) => ({
			id: t.id,
			name: t.name
		})),
		signupModes: SIGNUP_MODES
	};
};

/** Reads the `campaign_id` field and checks the campaign exists. */
function campaignFrom(data: FormData) {
	return getCampaign(formString(data, 'campaign_id'));
}

export const actions: Actions = {
	// Account for the TV: log in on it once, then it only ever shows /display.
	createDisplay: async ({ request }) => {
		const result = readCredentials(await request.formData(), { confirm: true });
		const echo = { action: 'createDisplay' as const };
		if (!result.ok) return formFail(result.error, { ...echo });
		try {
			await createUser(result.value.username, result.value.password, 'display');
		} catch (thrown) {
			if (thrown instanceof NameTakenError) return formFail('name_taken', { ...echo });
			throw thrown;
		}
		return { ...echo, success: true };
	},

	create: async ({ request, locals }) => {
		const data = await request.formData();
		const campaignName = formString(data, 'campaign_name');
		const templateId = formString(data, 'template_id');
		const echo = { action: 'create' as const, campaignName, templateId };

		const name = cleanCampaignName(campaignName);
		if (!name) return formFail('campaign_name', { ...echo });
		if (!findTemplate(templateId)) return formFail('template_invalid', { ...echo });

		// Without an active campaign the new one always becomes active.
		const activate = !locals.campaign || data.get('activate') === 'on';
		createCampaign({ name, templateId, activate });
		return { action: 'create' as const, success: true };
	},

	activate: async ({ request }) => {
		const campaign = campaignFrom(await request.formData());
		if (!campaign || !setActiveCampaign(campaign.id)) {
			return formFail('campaign_missing', { action: 'activate' }, 404);
		}
		return { action: 'activate' as const, success: true };
	},

	regenerate: async ({ request }) => {
		const campaign = campaignFrom(await request.formData());
		if (!campaign) {
			return formFail('campaign_missing', { action: 'regenerate' }, 404);
		}
		regenerateInviteCode(campaign.id);
		return { action: 'regenerate' as const, success: true };
	},

	// Hides or shows one part of the TV board.
	tvPanel: async ({ request }) => {
		const data = await request.formData();
		const campaign = campaignFrom(data);
		if (!campaign) {
			return formFail('campaign_missing', { action: 'tvPanel' }, 404);
		}
		const panel = formString(data, 'panel');
		if (!isTvPanel(panel)) return formFail('tv_panel_invalid', { action: 'tvPanel' });
		setTvPanelHidden(campaign.id, panel, data.get('hidden') === '1');
		emit({ type: 'scene.changed', campaignId: campaign.id, userId: '' });
		return { action: 'tvPanel' as const, success: true };
	},

	signupMode: async ({ request }) => {
		const data = await request.formData();
		const campaign = campaignFrom(data);
		if (!campaign) {
			return formFail('campaign_missing', { action: 'signupMode' }, 404);
		}
		const mode = formString(data, 'signup_mode');
		if (!SIGNUP_MODES.includes(mode as SignupMode)) {
			return formFail('signup_mode_invalid', { action: 'signupMode' });
		}
		setSignupMode(campaign.id, mode as SignupMode);
		return { action: 'signupMode' as const, success: true };
	}
};
