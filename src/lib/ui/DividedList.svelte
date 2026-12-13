<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		class?: string;
		/** The `<li>`s; each gets a divider under it. */
		children: Snippet;
	}

	// The page keeps its own `{#each}`, so ESLint still knows the item types.
	let { class: cls, children }: Props = $props();
</script>

<ul class={['list', cls]}>
	{@render children()}
</ul>

<style>
	.list {
		display: grid;
		gap: var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.list > :global(li) {
		display: grid;
		gap: var(--space-2);
		padding-bottom: var(--space-4);
		border-bottom: 1px solid var(--color-border);
	}
</style>
