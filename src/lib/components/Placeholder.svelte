<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel } from '#lib/ui/index.ts';

	interface Props {
		title: string;
		children?: Snippet;
	}

	let { title, children }: Props = $props();
</script>

<svelte:head><title>{title} · {m.app_name()}</title></svelte:head>

<h1>{m.placeholder_title({ page: title })}</h1>
<Panel variant="inset">
	<p>{m.placeholder_body()}</p>
</Panel>
{@render children?.()}
