<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Field from './Field.svelte';

	interface Props extends Omit<HTMLInputAttributes, 'class'> {
		label: string;
		hint?: string;
		error?: string | null;
		/** Goes on the wrapper, not the <input>. */
		class?: string;
	}

	// Prefill with `defaultValue`, not `value`: `value` is re-applied on hydration and wipes what
	// someone already typed.
	let { label, hint, error, class: cls, ...rest }: Props = $props();
</script>

<Field {label} {hint} {error} class={cls}>
	{#snippet control(aria)}
		<input {...rest} {...aria} />
	{/snippet}
</Field>
