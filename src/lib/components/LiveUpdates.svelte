<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CHARACTER_DEPENDENCY, CHAT_DEPENDENCY, EVENT_TYPES } from '#lib/platform/events.ts';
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
		for (const type of EVENT_TYPES) {
			source.addEventListener(type, (event) => {
				(type === 'chat.message' ? refreshChat : refresh)();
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
			}
			opened = true;
		});
		return () => source.close();
	});
</script>
