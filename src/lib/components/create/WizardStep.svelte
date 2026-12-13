<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** Inactive steps are only hidden, so their fields are still submitted. */
		active: boolean;
		/** The <section>, for validating and focusing the step. */
		element?: HTMLElement;
		children: Snippet;
	}

	let { title, active, element = $bindable(), children }: Props = $props();
</script>

<section bind:this={element} hidden={!active}>
	<h2 tabindex="-1">{title}</h2>
	{@render children()}
</section>

<style>
	section {
		display: grid;
		gap: var(--space-3);
	}

	section[hidden] {
		display: none;
	}

	h2:focus {
		outline: none;
	}
</style>
