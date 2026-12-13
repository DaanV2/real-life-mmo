import { formFail } from '#lib/server/actions.ts';
import { redirect } from '@sveltejs/kit';
import { count } from 'drizzle-orm';
import { normalizeUsername } from '#lib/domain/auth/auth-rules.ts';
import { BUILTIN_TEMPLATES } from '#lib/domain/template/index.ts';
import { hashPassword, signIn } from '#lib/server/auth.ts';
import { cleanCampaignName, findTemplate, insertCampaign } from '#lib/server/campaigns.ts';
import { formString, readCredentials } from '#lib/server/credentials.ts';
import { getDb } from '#lib/server/db/index.ts';
import { users } from '#lib/server/db/schema.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	templates: BUILTIN_TEMPLATES.map((t) => ({ id: t.id, name: t.name }))
});

// The route guard in hooks.server.ts only lets requests through while no users exist.
export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const campaignName = formString(data, 'campaign_name');
		const templateId = formString(data, 'template_id');
		const result = readCredentials(data, { confirm: true });
		const echo = {
			username: result.ok ? result.value.username : result.username,
			campaignName,
			templateId
		};

		if (!result.ok) return formFail(result.error, { ...echo });
		const name = cleanCampaignName(campaignName);
		if (!name) return formFail('campaign_name', { ...echo });
		if (!findTemplate(templateId)) return formFail('template_invalid', { ...echo });

		// Hash first: better-sqlite3 transactions must be synchronous.
		const passwordHash = await hashPassword(result.value.password);
		const login = normalizeUsername(result.value.username);
		const db = getDb();
		const gm = db.transaction((tx) => {
			// Re-check inside the transaction to avoid a race between two first-run submissions.
			const existing = tx.select({ n: count() }).from(users).get()?.n ?? 0;
			if (existing > 0) return null;
			const user = tx
				.insert(users)
				.values({ username: login, displayName: login, passwordHash, role: 'gm' })
				.returning()
				.get();
			insertCampaign(tx, { name, templateId, activate: true });
			return user;
		});
		if (!gm) return formFail('setup_done', { ...echo }, 409);

		signIn(cookies, gm.id);
		redirect(303, '/admin');
	}
};
