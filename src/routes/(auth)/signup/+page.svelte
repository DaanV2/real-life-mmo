<script lang="ts">
	import { resolve } from '$app/paths';
	import { formErrorMessage } from '#lib/domain/auth/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Form, FormError, Panel, TextInput } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.signup_title()} · {m.app_name()}</title></svelte:head>

<Panel title={m.signup_title()}>
	{#if !data.campaign}
		<p>{m.signup_no_campaign()}</p>
	{:else if data.signupMode === 'closed'}
		<p class="campaign">{m.campaign_badge({ name: data.campaign.name })}</p>
		<p>{m.signup_closed()}</p>
	{:else}
		<p class="campaign">{m.campaign_badge({ name: data.campaign.name })}</p>
		<p>{m.signup_intro()}</p>
		<Form>
			{#snippet children({ pending })}
				{#if data.signupMode === 'invite'}
					<TextInput
						label={m.field_invite_code()}
						name="code"
						autocomplete="off"
						autocapitalize="characters"
						spellcheck="false"
						required
						maxlength={12}
						defaultValue={form?.code ?? data.code}
					/>
				{/if}
				<TextInput
					label={m.field_character_name()}
					name="name"
					autocomplete="username"
					required
					minlength={2}
					maxlength={32}
					defaultValue={form?.name ?? ''}
				/>
				<TextInput
					label={m.field_password()}
					name="password"
					type="password"
					autocomplete="new-password"
					required
					minlength={6}
				/>
				<TextInput
					label={m.field_password_confirm()}
					name="password_confirm"
					type="password"
					autocomplete="new-password"
					required
					minlength={6}
				/>
				<FormError message={form?.error ? formErrorMessage(form.error) : null} />
				<Button type="submit" block disabled={pending}>{m.signup_submit()}</Button>
			{/snippet}
		</Form>
	{/if}
	<p class="form-alt">
		{m.signup_have_account()} <a href={resolve('/(auth)/login')}>{m.signup_login_link()}</a>
	</p>
</Panel>
