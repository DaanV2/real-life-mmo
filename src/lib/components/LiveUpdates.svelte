<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CHARACTER_DEPENDENCY, EVENT_TYPES } from '#lib/events.ts';

	// Opens one SSE stream and re-runs the loads that depend on the changed data.
	$effect(() => {
		const source = new EventSource(resolve('/api/events'));
		const refresh = () => void invalidate(CHARACTER_DEPENDENCY);
		for (const type of EVENT_TYPES) source.addEventListener(type, refresh);
		// SSE has no replay: after a reconnect (phone woke up) refetch what was missed.
		let opened = false;
		source.addEventListener('open', () => {
			if (opened) refresh();
			opened = true;
		});
		return () => source.close();
	});
</script>
