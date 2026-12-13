<script lang="ts">
	import FileField from '#lib/components/admin/FileField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Checkbox, Form, FormError, Panel } from '#lib/ui/index.ts';

	interface Props {
		maxMb: number;
		/** Without a campaign the imported one becomes active anyway. */
		hasCampaign: boolean;
		summary: {
			campaignName: string;
			items: number;
			scenes: number;
			characters: number;
			skipped: string[];
		} | null;
		error: string | null;
	}

	let { maxMb, hasCampaign, summary, error }: Props = $props();
</script>

<Panel title={m.data_import_title()}>
	<p class="muted">{m.data_import_hint()}</p>
	<Form action="?/campaign" enctype="multipart/form-data">
		{#snippet children({ pending })}
			<FileField label={m.data_import_file()} accept=".json,application/json" {maxMb} />
			<Checkbox label={m.data_import_characters()} name="characters" defaultChecked />
			{#if hasCampaign}
				<Checkbox label={m.data_import_activate()} name="activate" />
			{/if}
			<FormError message={error} />
			<Button type="submit" disabled={pending}>{m.data_import_button()}</Button>
		{/snippet}
	</Form>
	{#if summary}
		<div role="status">
			<p>
				{m.data_import_done({
					name: summary.campaignName,
					items: summary.items,
					scenes: summary.scenes,
					characters: summary.characters
				})}
			</p>
			{#if summary.skipped.length > 0}
				<p>{m.data_import_skipped({ names: summary.skipped.join(', ') })}</p>
			{/if}
		</div>
	{/if}
</Panel>
