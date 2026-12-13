<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/ui/index.ts';

	interface Props extends Omit<HTMLButtonAttributes, 'type' | 'onclick' | 'children'> {
		/** The question, e.g. "Delete Sword? This cannot be undone." */
		message: string;
		/** Name of the action the confirm button runs, e.g. `?/delete`. */
		formaction: string;
		variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
		/** Label of the button that goes ahead. Defaults to "Delete". */
		confirmLabel?: string;
		/** The label of the button that opens the question. */
		children: Snippet;
	}

	// Place inside a <Form>: the confirm button submits the surrounding form with `formaction`.
	let {
		message,
		formaction,
		variant = 'danger',
		confirmLabel = m.confirm_delete(),
		children,
		...rest
	}: Props = $props();

	let dialog: HTMLDialogElement;
	const uid = $props.id();
</script>

<Button type="button" {variant} onclick={() => dialog.showModal()} {...rest}>
	{@render children()}
</Button>

<dialog bind:this={dialog} class="dialog" aria-labelledby="{uid}-message">
	<p class="confirm__message" id="{uid}-message">{message}</p>
	<div class="confirm__actions">
		<Button type="button" variant="secondary" onclick={() => dialog.close()}>
			{m.confirm_cancel()}
		</Button>
		<Button type="submit" variant="danger" {formaction} onclick={() => dialog.close()}>
			{confirmLabel}
		</Button>
	</div>
</dialog>

<style>
	.confirm__message {
		margin: 0 0 var(--space-4);
	}

	.confirm__actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--space-3);
	}
</style>
