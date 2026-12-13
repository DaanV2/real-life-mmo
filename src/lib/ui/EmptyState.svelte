<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** What is missing, e.g. "No items yet." */
		message: string;
		/** A way to fix it, such as a link. */
		children?: Snippet;
	}

	let { message, children }: Props = $props();
</script>

<p class="muted">{message}</p>
{@render children?.()}
