<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		open: boolean;
		title: string;
		children: Snippet;
		onclose?: () => void;
	}

	let { open = $bindable(), title, children, onclose }: Props = $props();

	let dialog = $state<HTMLDialogElement>();
	const titleId = $props.id();

	// The native <dialog> gives us focus trapping, Escape, the top layer and focus return.
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});

	function closed() {
		open = false;
		onclose?.();
	}
</script>

<!-- Clicking the dimmed area (the dialog element itself, outside its panel) closes it. -->
<dialog
	bind:this={dialog}
	class="modal"
	aria-labelledby={titleId}
	onclose={closed}
	onclick={(e) => e.target === dialog && dialog?.close()}
>
	<div class="modal__panel">
		<header class="modal__header">
			<h2 class="modal__title" id={titleId}>{title}</h2>
			<button type="button" class="modal__close" onclick={() => dialog?.close()}>
				<span aria-hidden="true">×</span>
				<span class="visually-hidden">{m.modal_close()}</span>
			</button>
		</header>
		<!-- Rendered only while open, so every opening starts from fresh form defaults. -->
		{#if open}
			<div class="modal__body">{@render children()}</div>
		{/if}
	</div>
</dialog>

<style>
	.modal {
		width: min(34rem, calc(100vw - var(--space-4) * 2));
		max-height: calc(100dvh - var(--space-4) * 2);
		padding: 0;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-panel);
		background: var(--color-surface-solid);
		color: var(--color-text);
		box-shadow:
			var(--shadow-panel),
			0 0 40px -10px var(--color-glow);
		overflow: hidden;
	}

	.modal[open] {
		animation: modal-in 0.18s ease-out;
	}

	.modal::backdrop {
		background: rgb(2 8 24 / 0.6);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}

	@keyframes modal-in {
		from {
			opacity: 0;
			transform: translateY(12px) scale(0.98);
		}
	}

	.modal__panel {
		display: flex;
		flex-direction: column;
		max-height: calc(100dvh - var(--space-4) * 2);
	}

	.modal__header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		padding: var(--space-3) var(--space-3) var(--space-3) var(--space-5);
		border-bottom: 1px solid var(--color-border);
	}

	.modal__title {
		margin: 0;
		font-size: var(--text-lg);
	}

	.modal__close {
		display: grid;
		place-items: center;
		flex: none;
		width: var(--tap-target);
		height: var(--tap-target);
		border: 0;
		border-radius: var(--radius-control);
		background: transparent;
		color: var(--color-text-muted);
		font-size: 1.75rem;
		line-height: 1;
		cursor: pointer;
	}

	.modal__close:hover {
		background: var(--color-surface-sunken);
		color: var(--color-text);
	}

	.modal__body {
		padding: var(--space-5);
		overflow-y: auto;
	}

	/* Phones: the dialog becomes a sheet sliding up from the bottom edge. */
	@media (max-width: 767px) {
		.modal {
			width: 100vw;
			max-width: 100vw;
			margin: auto 0 0;
			border-bottom: 0;
			border-radius: var(--radius-panel) var(--radius-panel) 0 0;
		}

		.modal__body {
			padding: var(--space-4);
		}
	}
</style>
