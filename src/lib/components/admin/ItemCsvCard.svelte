<script lang="ts">
	import { resolve } from '$app/paths';
	import FileField from '#lib/components/admin/FileField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Checkbox, Form, FormError, Panel } from '#lib/ui/index.ts';

	interface Props {
		maxMb: number;
		counts: { added: number; updated: number; skipped: number } | null;
		error: string | null;
	}

	let { maxMb, counts, error }: Props = $props();
</script>

<Panel title={m.data_items_title()}>
	<p class="muted">{m.data_items_hint()}</p>
	<p>
		<a
			class="download"
			href="{resolve('/(app)/admin/data/export')}?type=items"
			data-sveltekit-reload
		>
			{m.data_items_download()}
		</a>
	</p>
	<Form action="?/items" enctype="multipart/form-data">
		{#snippet children({ pending })}
			<FileField label={m.data_items_file()} accept=".csv,text/csv" {maxMb} />
			<Checkbox label={m.data_items_update()} name="update" />
			<FormError message={error} />
			<Button type="submit" variant="secondary" disabled={pending}>{m.data_items_button()}</Button>
		{/snippet}
	</Form>
	{#if counts}
		<p role="status">{m.data_items_done(counts)}</p>
	{/if}
</Panel>

<style>
	.download {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-target);
	}
</style>
