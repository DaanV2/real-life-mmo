<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconTile from './IconTile.svelte';

	interface Props {
		name: string;
		/** Picture URL; the first letter of `name` otherwise. */
		icon?: string | null;
		class?: string;
		/** Extra content after the name, e.g. rounds left. */
		children?: Snippet;
	}

	// Sized in `em`, so set `font-size` on the surroundings to scale it (the TV uses cqw).
	let { name, icon, class: cls, children }: Props = $props();
</script>

<span class={['chip', cls]}>
	<IconTile {name} src={icon} size="1.6em" fit="cover" />
	<span>{name}</span>
	{@render children?.()}
</span>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
		padding: 0.15em 0.6em 0.15em 0.25em;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-pill);
		background: var(--color-surface-sunken);
	}
</style>
