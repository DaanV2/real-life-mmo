<script lang="ts">
	import { enhance } from '$app/forms';
	import { formErrorMessage } from '#lib/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let pending = $state(false);
</script>

<svelte:head><title>{m.setup_title()} · {m.app_name()}</title></svelte:head>

<Panel title={m.setup_title()} variant="accent">
	<p>{m.setup_intro()}</p>
	<form
		method="POST"
		use:enhance={() => {
			pending = true;
			return async ({ update }) => {
				await update();
				pending = false;
			};
		}}
	>
		<label>
			{m.field_username()}
			<input
				name="username"
				autocomplete="username"
				autocapitalize="none"
				required
				minlength="3"
				maxlength="32"
				value={form?.username ?? ''}
			/>
		</label>
		<label>
			{m.field_password()}
			<input name="password" type="password" autocomplete="new-password" required minlength="6" />
		</label>
		<label>
			{m.field_password_confirm()}
			<input
				name="password_confirm"
				type="password"
				autocomplete="new-password"
				required
				minlength="6"
			/>
		</label>
		{#if form?.error}<p class="form-error" role="alert">{formErrorMessage(form.error)}</p>{/if}
		<Button type="submit" block disabled={pending}>{m.setup_submit()}</Button>
	</form>
</Panel>
