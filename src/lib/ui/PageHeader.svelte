<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** Where the back link goes (already run through `resolve()`); needs `backLabel`. */
		backHref?: string;
		backLabel?: string;
		/** One muted line under the title. */
		intro?: string;
		/** Extra links or buttons under the heading. */
		children?: Snippet;
	}

	let { title, backHref, backLabel, intro, children }: Props = $props();
</script>

{#if backHref && backLabel}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller passes a resolve()d path -->
	<p><a href={backHref}>{backLabel}</a></p>
{/if}
<h1>{title}</h1>
{#if intro}<p class="muted intro">{intro}</p>{/if}
{@render children?.()}

<style>
	.intro {
		margin-bottom: var(--space-4);
	}
</style>
