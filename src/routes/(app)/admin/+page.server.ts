import { fail } from '@sveltejs/kit';
import { PORT } from '$app/env/private';
import { joinBase, type QrSvg } from '#lib/qr.ts';
import { emit } from '#lib/server/events.ts';
import { getLanUrls } from '#lib/server/lan.ts';
import { qrSvg } from '#lib/server/qr.ts';
import { BUILTIN_TEMPLATES } from '#lib/templates/index.ts';
import {
	cleanCampaignName,
	createCampaign,
	findTemplate,
	getCampaign,
	isJoinQrHidden,
	listCampaigns,
	regenerateInviteCode,
	setActiveCampaign,
	setJoinQrHidden,
	setSignupMode
} from '#lib/server/campaigns.ts';
import { listCampaignCharacters } from '#lib/server/characters.ts';
import { listCustomTemplates } from '#lib/server/templates.ts';
import { createUser, findStaffUser } from '#lib/server/auth.ts';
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
		joinQrHidden: locals.campaign ? isJoinQrHidden(locals.campaign.id) : false,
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
		if (!result.ok) return fail(400, { ...echo, error: result.error });
		if (findStaffUser(result.value.username)) {
			return fail(400, { ...echo, error: 'name_taken' as const });
		}
		await createUser(result.value.username, result.value.password, 'display');
		return { ...echo, success: true };
	},

	create: async ({ request, locals }) => {
		const data = await request.formData();
		const campaignName = formString(data, 'campaign_name');
		const templateId = formString(data, 'template_id');
		const echo = { action: 'create' as const, campaignName, templateId };

		const name = cleanCampaignName(campaignName);
		if (!name) return fail(400, { ...echo, error: 'campaign_name' as const });
		if (!findTemplate(templateId))
			return fail(400, { ...echo, error: 'template_invalid' as const });

		// Without an active campaign the new one always becomes active.
		const activate = !locals.campaign || data.get('activate') === 'on';
		createCampaign({ name, templateId, activate });
		return { action: 'create' as const, success: true };
	},

	activate: async ({ request }) => {
		const campaign = campaignFrom(await request.formData());
		if (!campaign || !setActiveCampaign(campaign.id)) {
			return fail(404, { action: 'activate' as const, error: 'campaign_missing' as const });
		}
		return { action: 'activate' as const, success: true };
	},

	regenerate: async ({ request }) => {
		const campaign = campaignFrom(await request.formData());
		if (!campaign) {
			return fail(404, { action: 'regenerate' as const, error: 'campaign_missing' as const });
		}
		regenerateInviteCode(campaign.id);
		return { action: 'regenerate' as const, success: true };
	},

	// Hides or shows the join QR on the TV.
	joinQr: async ({ request }) => {
		const data = await request.formData();
		const campaign = campaignFrom(data);
		if (!campaign) {
			return fail(404, { action: 'joinQr' as const, error: 'campaign_missing' as const });
		}
		setJoinQrHidden(campaign.id, data.get('hidden') === '1');
		emit({ type: 'scene.changed', campaignId: campaign.id, userId: '' });
		return { action: 'joinQr' as const, success: true };
	},

	signupMode: async ({ request }) => {
		const data = await request.formData();
		const campaign = campaignFrom(data);
		if (!campaign) {
			return fail(404, { action: 'signupMode' as const, error: 'campaign_missing' as const });
		}
		const mode = formString(data, 'signup_mode');
		if (!SIGNUP_MODES.includes(mode as SignupMode)) {
			return fail(400, { action: 'signupMode' as const, error: 'signup_mode_invalid' as const });
		}
		setSignupMode(campaign.id, mode as SignupMode);
		return { action: 'signupMode' as const, success: true };
	}
};
