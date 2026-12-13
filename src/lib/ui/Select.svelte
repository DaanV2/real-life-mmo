<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import Field from './Field.svelte';

	interface Props extends Omit<HTMLSelectAttributes, 'class' | 'children'> {
		label: string;
		hint?: string;
		error?: string | null;
		/** Goes on the wrapper, not the <select>. */
		class?: string;
		/** The <option>s. */
		children: Snippet;
	}

	let { label, hint, error, class: cls, children, ...rest }: Props = $props();
</script>

<Field {label} {hint} {error} class={cls}>
	{#snippet control(aria)}
		<select {...rest} {...aria}>{@render children()}</select>
	{/snippet}
</Field>
