// Realtime events pushed to browsers over SSE (see src/routes/api/events/+server.ts).
// Pure logic so the delivery rules can be unit tested.

export const EVENT_TYPES = [
	'character.updated',
	'effect.applied',
	'effect.expired',
	'trade.updated'
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface AppEvent {
	type: EventType;
	campaignId: string;
	/** Character (player user id) the event is about; trades emit one event per participant. */
	userId: string;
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
	if (subscriber.role === 'gm') return true;
	if (subscriber.campaignId !== event.campaignId) return false;
	// Players only hear about their own character; the TV shows the whole party.
	return subscriber.role === 'display' || subscriber.userId === event.userId;
}

/** `invalidate()` key that character-related loads depend on. */
export const CHARACTER_DEPENDENCY = 'app:character';
