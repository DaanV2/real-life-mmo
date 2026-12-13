<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		/** Help text under the control, linked to it with aria-describedby. */
		hint?: string;
		/** Field-level error; marks the control invalid. */
		error?: string | null;
		class?: string;
		/** The control. Spread `aria` onto it so the hint and error are announced. */
		control: Snippet<
			[aria: { 'aria-describedby': string | undefined; 'aria-invalid': true | undefined }]
		>;
	}

	let { label, hint, error, class: cls, control }: Props = $props();

	const uid = $props.id();
	const hintId = `${uid}-hint`;
	const errorId = `${uid}-error`;
	const describedby = $derived(
		[hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
	);
</script>

<div class={['field', cls]}>
	<label>
		{label}
		{@render control({ 'aria-describedby': describedby, 'aria-invalid': error ? true : undefined })}
	</label>
	{#if hint}<span class="hint" id={hintId}>{hint}</span>{/if}
	{#if error}<p class="field__error" id={errorId} role="alert">{error}</p>{/if}
</div>

<style>
	.field__error {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-danger);
	}
</style>
