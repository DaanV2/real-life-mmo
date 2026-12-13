<script lang="ts">
	import { localize, type LocalizedText } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Checkbox, Form, FormError, Panel, Select, TextInput } from '#lib/ui/index.ts';

	interface Props {
		templates: { id: string; name: LocalizedText }[];
		/** Without an active campaign the new one always becomes active, so there is nothing to ask. */
		hasCampaign: boolean;
		/** The name to echo back after a failed submit. */
		campaignName: string | undefined;
		error: string | null;
	}

	let { templates, hasCampaign, campaignName, error }: Props = $props();
</script>

<Panel title={m.admin_create_campaign()}>
	<Form action="?/create">
		{#snippet children({ pending })}
			<TextInput
				label={m.field_campaign_name()}
				name="campaign_name"
				required
				maxlength={60}
				defaultValue={campaignName}
			/>
			<Select label={m.field_template()} name="template_id" required>
				{#each templates as template (template.id)}
					<option value={template.id}>{localize(template.name)}</option>
				{/each}
			</Select>
			{#if hasCampaign}
				<Checkbox label={m.field_make_active()} name="activate" />
			{/if}
			<FormError message={error} />
			<Button type="submit" disabled={pending}>{m.admin_create_submit()}</Button>
		{/snippet}
	</Form>
</Panel>
