<script lang="ts">
	import { enhance } from '$app/forms';
	import { formErrorMessage } from '#lib/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/templates/index.ts';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let pending = $state(false);
</script>

<svelte:head><title>{m.setup_title()} · {m.app_name()}</title></svelte:head>

<Panel title={m.setup_title()} variant="accent">
	<p>{m.setup_intro()}</p>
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
		<fieldset>
			<legend>{m.setup_gm_legend()}</legend>
			<label>
				{m.field_username()}
				<input
					name="username"
					autocomplete="username"
					autocapitalize="none"
					required
					minlength="3"
					maxlength="32"
					defaultValue={form?.username ?? ''}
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
		</fieldset>
		<fieldset>
			<legend>{m.setup_campaign_legend()}</legend>
			<label>
				{m.field_campaign_name()}
				<input
					name="campaign_name"
					required
					maxlength="60"
					defaultValue={form?.campaignName ?? ''}
				/>
			</label>
			<label>
				{m.field_template()}
				<select name="template_id" required>
					{#each data.templates as template (template.id)}
						<option value={template.id} selected={form?.templateId === template.id}>
							{localize(template.name)}
						</option>
					{/each}
				</select>
			</label>
		</fieldset>
		{#if form?.error}<p class="form-error" role="alert">{formErrorMessage(form.error)}</p>{/if}
		<Button type="submit" block disabled={pending}>{m.setup_submit()}</Button>
	</form>
</Panel>
