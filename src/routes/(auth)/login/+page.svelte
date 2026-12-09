<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { formErrorMessage } from '#lib/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let pending = $state(false);
</script>

<svelte:head><title>{m.login_title()} · {m.app_name()}</title></svelte:head>

<Panel title={m.login_title()}>
	<form
		class="form"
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
				value={form?.username ?? ''}
			/>
		</label>
		<label>
			{m.field_password()}
			<input name="password" type="password" autocomplete="current-password" required />
		</label>
		{#if form?.error}<p class="form-error" role="alert">{formErrorMessage(form.error)}</p>{/if}
		<Button type="submit" block disabled={pending}>{m.login_submit()}</Button>
	</form>
	<p class="form-alt">
		{m.login_no_account()} <a href={resolve('/(auth)/signup')}>{m.login_signup_link()}</a>
	</p>
</Panel>
