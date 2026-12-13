import { CHAT_DEPENDENCY } from '#lib/platform/events.ts';
import { listContacts } from '#lib/server/chat.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHAT_DEPENDENCY);
	const { user, campaign } = locals;
	return { contacts: user && campaign ? listContacts(campaign.id, user.id) : [] };
};
