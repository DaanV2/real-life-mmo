<script lang="ts">
	import { resolve } from '$app/paths';
	import { formErrorMessage } from '#lib/domain/auth/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Form, FormError, Panel, TextInput } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.login_title()} · {m.app_name()}</title></svelte:head>

<Panel title={m.login_title()}>
	{#if data.campaign}<p class="campaign">{m.campaign_badge({ name: data.campaign.name })}</p>{/if}
	<Form>
		{#snippet children({ pending })}
			<TextInput
				label={m.field_login_name()}
				hint={m.login_name_hint()}
				name="name"
				autocomplete="username"
				autocapitalize="none"
				required
				defaultValue={form?.name ?? ''}
			/>
			<TextInput
				label={m.field_password()}
				name="password"
				type="password"
				autocomplete="current-password"
				required
			/>
			<FormError message={form?.error ? formErrorMessage(form.error) : null} />
			<Button type="submit" block disabled={pending}>{m.login_submit()}</Button>
		{/snippet}
	</Form>
	<p class="form-alt">
		{m.login_no_account()} <a href={resolve('/(auth)/signup')}>{m.login_signup_link()}</a>
	</p>
</Panel>
