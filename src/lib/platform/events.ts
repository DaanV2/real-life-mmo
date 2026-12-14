// Realtime events pushed to browsers over SSE (see src/routes/api/events/+server.ts).
// Pure logic so the delivery rules can be unit tested.

export const EVENT_TYPES = [
	'character.updated',
	'effect.applied',
	'effect.expired',
	'trade.updated',
	'chat.message',
	'scene.changed',
	'initiative.updated',
	'minigame.updated'
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface AppEvent {
	type: EventType;
	campaignId: string;
	/** Character (player user id) the event is about; trades emit one event per participant. */
	userId: string;
	/** `chat.message` only: the sender. `userId` is then the recipient. */
	fromUserId?: string;
}

export interface Subscriber {
	userId: string;
	role: 'gm' | 'player' | 'display';
	/** Active campaign when the stream was opened. */
	campaignId: string | null;
}

/**
 * Whether a subscriber receives an event. `activeCampaignId` is read at emit time: a campaign
 * switch signs players out, but their open stream would otherwise keep receiving events.
 */
export function shouldDeliver(
	event: AppEvent,
	subscriber: Subscriber,
	activeCampaignId: string | null
): boolean {
	if (event.campaignId !== activeCampaignId) return false;
	// Chat is private: only the two people in the conversation hear about it, the GM included.
	if (event.type === 'chat.message') {
		return subscriber.userId === event.userId || subscriber.userId === event.fromUserId;
	}
	if (subscriber.role === 'gm') return true;
	// Minigames are between the GM and one player; the TV never shows them.
	if (event.type === 'minigame.updated' && subscriber.role === 'display') return false;
	if (subscriber.campaignId !== event.campaignId) return false;
	// The scene and the initiative order are shared by the whole table (`userId` is empty).
	if (event.type === 'scene.changed' || event.type === 'initiative.updated') return true;
	// Players only hear about their own character; the TV shows the whole party.
	return subscriber.role === 'display' || subscriber.userId === event.userId;
}

/** `invalidate()` key that character-related loads depend on. */
export const CHARACTER_DEPENDENCY = 'app:character';

/** `invalidate()` key that chat loads (conversation list, messages, unread badge) depend on. */
export const CHAT_DEPENDENCY = 'app:chat';

/** `invalidate()` key that minigame loads (the notices in the shell, the minigame pages) depend on. */
export const MINIGAME_DEPENDENCY = 'app:minigame';
