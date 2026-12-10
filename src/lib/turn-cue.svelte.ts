// Shared by the in-app turn order and the TV strip: when the active combatant changes, mark the
// new one as "arrived" for a moment (CSS plays the animation) and play the turn sound.

import { createChangeTracker } from './feedback';
import { play } from './sound.svelte';

const ARRIVE_MS = 700;

/** Call during component setup. `arrived` is the id that just became active, or null. */
export function watchTurn(activeId: () => string | null): { readonly arrived: string | null } {
	const changed = createChangeTracker<string | null>();
	let arrived = $state<string | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		const id = activeId();
		if (!changed(id) || id === null) return;
		arrived = id;
		play('turn');
		clearTimeout(timer);
		timer = setTimeout(() => (arrived = null), ARRIVE_MS);
	});
	$effect(() => () => clearTimeout(timer));

	return {
		get arrived() {
			return arrived;
		}
	};
}
