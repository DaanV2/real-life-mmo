<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The rows: `li.campaigns__item` holding a name, a meta line and an optional aside. */
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<ul class="campaigns">
	{@render children()}
</ul>

<style>
	.campaigns {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* The rows come from the parent's snippet, so they are outside this component's style scope. */
	.campaigns :global(.campaigns__item) {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 0 var(--space-3);
		padding: var(--space-2) 0;
		border-bottom: 1px solid var(--color-border);
	}

	.campaigns :global(.campaigns__name) {
		font-weight: 700;
	}

	.campaigns :global(.campaigns__meta) {
		grid-column: 1;
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.campaigns :global(.campaigns__item > :is(form, .badge)) {
		grid-column: 2;
		grid-row: 1 / span 2;
	}
</style>
