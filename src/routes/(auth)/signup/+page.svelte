<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { formErrorMessage } from '#lib/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let pending = $state(false);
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
			{#if data.signupMode === 'invite'}
				<label>
					{m.field_invite_code()}
					<input
						name="code"
						autocomplete="off"
						autocapitalize="characters"
						spellcheck="false"
						required
						maxlength="12"
						defaultValue={form?.code ?? data.code}
					/>
				</label>
			{/if}
			<label>
				{m.field_character_name()}
				<input
					name="name"
					autocomplete="username"
					required
					minlength="2"
					maxlength="32"
					defaultValue={form?.name ?? ''}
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
			<Button type="submit" block disabled={pending}>{m.signup_submit()}</Button>
		</form>
	{/if}
	<p class="form-alt">
		{m.signup_have_account()} <a href={resolve('/(auth)/login')}>{m.signup_login_link()}</a>
	</p>
</Panel>
