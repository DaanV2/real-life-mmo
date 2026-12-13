<script lang="ts">
	import { formErrorMessage } from '#lib/domain/auth/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/domain/template/index.ts';
	import { Button, Form, FormError, Panel, Select, TextInput } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.setup_title()} · {m.app_name()}</title></svelte:head>

<Panel title={m.setup_title()} variant="accent">
	<p>{m.setup_intro()}</p>
	<Form>
		{#snippet children({ pending })}
			<fieldset>
				<legend>{m.setup_gm_legend()}</legend>
				<TextInput
					label={m.field_username()}
					name="username"
					autocomplete="username"
					autocapitalize="none"
					required
					minlength={3}
					maxlength={32}
					defaultValue={form?.username ?? ''}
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
			</fieldset>
			<fieldset>
				<legend>{m.setup_campaign_legend()}</legend>
				<TextInput
					label={m.field_campaign_name()}
					name="campaign_name"
					required
					maxlength={60}
					defaultValue={form?.campaignName ?? ''}
				/>
				<Select label={m.field_template()} name="template_id" required>
					{#each data.templates as template (template.id)}
						<option value={template.id} selected={form?.templateId === template.id}>
							{localize(template.name)}
						</option>
					{/each}
				</Select>
			</fieldset>
			<FormError message={form?.error ? formErrorMessage(form.error) : null} />
			<Button type="submit" block disabled={pending}>{m.setup_submit()}</Button>
		{/snippet}
	</Form>
</Panel>
