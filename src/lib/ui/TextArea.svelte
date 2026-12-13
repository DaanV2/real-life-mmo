<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import Field from './Field.svelte';

	interface Props extends Omit<HTMLTextareaAttributes, 'class'> {
		label: string;
		hint?: string;
		error?: string | null;
		/** Goes on the wrapper, not the <textarea>. */
		class?: string;
	}

	// Prefill with `defaultValue`, not `value` (see TextInput).
	let { label, hint, error, class: cls, ...rest }: Props = $props();
</script>

<Field {label} {hint} {error} class={cls}>
	{#snippet control(aria)}
		<textarea {...rest} {...aria}></textarea>
	{/snippet}
</Field>
