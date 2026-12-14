<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		CHARACTER_DEPENDENCY,
		CHAT_DEPENDENCY,
		EVENT_TYPES,
		MINIGAME_DEPENDENCY,
		type EventType
	} from '#lib/platform/events.ts';
	import { parseEventUserId, soundForEvent } from '#lib/platform/feedback.ts';
	import { initSound, play } from '#lib/platform/sound.svelte.ts';

	interface Props {
		/** Signed-in user id, so a chat sound only plays for the recipient. */
		selfId?: string | null;
	}

	let { selfId = null }: Props = $props();

	// Opens one SSE stream and re-runs the loads that depend on the changed data.
	$effect(() => {
		initSound();
		const source = new EventSource(resolve('/api/events'));
		const refresh = () => void invalidate(CHARACTER_DEPENDENCY);
		const refreshChat = () => void invalidate(CHAT_DEPENDENCY);
		const refreshMinigames = () => void invalidate(MINIGAME_DEPENDENCY);
		const refreshFor = (type: EventType) =>
			type === 'chat.message'
				? refreshChat
				: type === 'minigame.updated'
					? refreshMinigames
					: refresh;
		for (const type of EVENT_TYPES) {
			source.addEventListener(type, (event) => {
				refreshFor(type)();
				const userId = parseEventUserId((event as MessageEvent<string>).data);
				const name = soundForEvent(type, userId, selfId);
				if (name) play(name);
			});
		}
		// SSE has no replay: after a reconnect (phone woke up) refetch what was missed.
		let opened = false;
		source.addEventListener('open', () => {
			if (opened) {
				refresh();
				refreshChat();
				refreshMinigames();
			}
			opened = true;
		});
		return () => source.close();
	});
</script>
