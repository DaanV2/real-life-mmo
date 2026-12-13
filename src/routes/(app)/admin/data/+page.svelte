<script lang="ts">
	import { resolve } from '$app/paths';
	import ExportCard from '#lib/components/admin/ExportCard.svelte';
	import ImportCard from '#lib/components/admin/ImportCard.svelte';
	import ItemCsvCard from '#lib/components/admin/ItemCsvCard.svelte';
	import { transferErrorMessage } from '#lib/domain/transfer/errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) =>
		form && 'problem' in form && form.problem && form.action === action
			? transferErrorMessage(form.problem)
			: null;
</script>

<svelte:head><title>{m.data_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.data_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
	intro={m.data_intro()}
/>

<div class="data">
	{#if data.campaigns.length > 0}
		<ExportCard campaigns={data.campaigns} activeId={data.activeId} />
	{/if}

	<ImportCard
		maxMb={data.maxMb}
		hasCampaign={!!data.activeId}
		summary={(form && 'summary' in form && form.summary) || null}
		error={errorFor('campaign')}
	/>

	{#if data.activeId}
		<ItemCsvCard
			maxMb={data.maxMb}
			counts={(form && 'counts' in form && form.counts) || null}
			error={errorFor('items')}
		/>
	{/if}
</div>

<style>
	.data {
		display: grid;
		gap: var(--space-5);
	}
</style>
