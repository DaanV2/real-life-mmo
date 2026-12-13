<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLFormAttributes } from 'svelte/elements';
	import { enhance, type SubmitFunction } from '$app/forms';

	interface Props extends Omit<HTMLFormAttributes, 'children' | 'method' | 'action'> {
		/** The named action, e.g. `?/create`. Leave out for the page's default action. */
		action?: string;
		/** Skip the `.form` stack layout (for a lone button or an inline row). */
		bare?: boolean;
		/** Clear the fields after a successful submit (default). Turn off for forms that stay open for editing. */
		reset?: boolean;
		/** `pending` is true from submit until the result is applied: disable the submit button with it. */
		children: Snippet<[state: { pending: boolean }]>;
	}

	let { action, bare = false, reset = true, class: cls, children, ...rest }: Props = $props();

	let pending = $state(false);

	const submit: SubmitFunction = () => {
		pending = true;
		return async ({ update }) => {
			try {
				await update({ reset });
			} finally {
				pending = false;
			}
		};
	};
</script>

<form
	method="POST"
	{action}
	class={[!bare && 'form', cls]}
	aria-busy={pending}
	use:enhance={submit}
	{...rest}
>
	{@render children({ pending })}
</form>
