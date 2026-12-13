import { formFail } from '#lib/server/actions.ts';
import { error } from '@sveltejs/kit';
import { parseChatBody } from '#lib/domain/chat/chat.ts';
import { CHAT_DEPENDENCY } from '#lib/platform/events.ts';
import {
	findContact,
	listConversation,
	markConversationRead,
	sendMessage
} from '#lib/server/chat.ts';
import { formString } from '#lib/server/credentials.ts';
import type { Actions, PageServerLoad } from './$types';

function target(locals: App.Locals, id: string) {
	const { user, campaign } = locals;
	const contact = user && campaign && findContact(campaign.id, user.id, id);
	if (!user || !campaign || !contact) error(404, 'Conversation not found');
	return { user, campaign, contact };
}

export const load: PageServerLoad = ({ locals, params, depends }) => {
	depends(CHAT_DEPENDENCY);
	const { user, campaign, contact } = target(locals, params.id);
	// Opening the conversation reads it. The page re-invalidates when this was > 0 so the layout's
	// unread badge (loaded in parallel, before this ran) catches up.
	const markedRead = markConversationRead(campaign.id, user.id, contact.id);
	return {
		contact,
		messages: listConversation(campaign.id, user.id, contact.id),
		markedRead
	};
};

export const actions: Actions = {
	send: async ({ request, locals, params }) => {
		const { user, campaign, contact } = target(locals, params.id);
		const result = parseChatBody(formString(await request.formData(), 'body'));
		if (!result.ok) return formFail(result.error);
		sendMessage(campaign.id, user.id, contact.id, result.body);
		return { success: true };
	}
};
