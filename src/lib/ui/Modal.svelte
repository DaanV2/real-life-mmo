<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title: string;
		/** Accessible name of the close button. */
		closeLabel: string;
		/** Rendered only while open, so fields start from their defaults every time. */
		children: Snippet;
	}

	let { open = $bindable(), title, closeLabel, children }: Props = $props();

	let dialog: HTMLDialogElement;
	const uid = $props.id();

	$effect(() => {
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="dialog"
	aria-labelledby="{uid}-title"
	onclose={() => (open = false)}
>
	{#if open}
		<h2 class="modal__title" id="{uid}-title">{title}</h2>
		{@render children()}
		<!-- Last in the DOM, so the first field gets focus when the dialog opens. -->
		<button
			type="button"
			class="modal__close"
			aria-label={closeLabel}
			onclick={() => dialog.close()}
		>
			&times;
		</button>
	{/if}
</dialog>

<style>
	.modal__title {
		margin: 0 0 var(--space-4);
		/* Keeps the title clear of the close button. */
		padding-right: var(--tap-target);
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}

	.modal__close {
		position: absolute;
		top: var(--space-3);
		right: var(--space-3);
		width: var(--tap-target);
		height: var(--tap-target);
		border: 0;
		border-radius: var(--radius-control);
		background: transparent;
		color: var(--color-text-muted);
		font-size: var(--text-2xl);
		line-height: 1;
		cursor: pointer;
	}
</style>
