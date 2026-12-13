import { shouldDeliver, type AppEvent, type Subscriber } from '#lib/platform/events.ts';
import { getActiveCampaign } from './campaigns';

type Listener = (event: AppEvent) => void;

// Kept on globalThis so a Vite HMR reload of this module doesn't orphan open streams.
const globals = globalThis as { __rlmmoListeners?: Map<Listener, Subscriber> };
const listeners = (globals.__rlmmoListeners ??= new Map<Listener, Subscriber>());

/** Registers a listener; returns the function that removes it. */
export function subscribe(subscriber: Subscriber, listener: Listener): () => void {
	listeners.set(listener, subscriber);
	return () => listeners.delete(listener);
}

/** Sends an event to every connected browser that should hear about it. */
export function emit(event: AppEvent): void {
	if (listeners.size === 0) return;
	const activeId = getActiveCampaign()?.id ?? null;
	for (const [listener, subscriber] of listeners) {
		if (shouldDeliver(event, subscriber, activeId)) listener(event);
	}
}
