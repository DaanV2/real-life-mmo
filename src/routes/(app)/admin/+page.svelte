<script lang="ts">
	import CampaignCard from '#lib/components/admin/CampaignCard.svelte';
	import CampaignList from '#lib/components/admin/CampaignList.svelte';
	import CharacterList from '#lib/components/admin/CharacterList.svelte';
	import LanCard from '#lib/components/admin/LanCard.svelte';
	import NewCampaignForm from '#lib/components/admin/NewCampaignForm.svelte';
	import ToolGrid from '#lib/components/admin/ToolGrid.svelte';
	import TvPanelsCard from '#lib/components/admin/TvPanelsCard.svelte';
	import TvAccountForm from '#lib/components/admin/TvAccountForm.svelte';
	import { formErrorMessage } from '#lib/domain/auth/form-errors.ts';
	import { localize } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const active = $derived(data.campaigns.find((c) => c.id === data.activeId));

	function templateName(id: string): string {
		const template = data.templates.find((t) => t.id === id);
		return template ? localize(template.name) : id;
	}

	const errorFor = (action: string) =>
		form && 'error' in form && form.action === action ? formErrorMessage(form.error) : null;
</script>

<svelte:head><title>{m.nav_admin()} · {m.app_name()}</title></svelte:head>

<PageHeader title={m.nav_admin()} />

<div class="admin">
	<CampaignCard
		campaign={active}
		{templateName}
		signupModes={data.signupModes}
		error={errorFor('regenerate') ?? errorFor('signupMode')}
	/>

	{#if active}
		<TvPanelsCard campaignId={active.id} hidden={data.hiddenPanels} error={errorFor('tvPanel')} />
	{/if}

	<LanCard lan={data.lan} lanUrls={data.lanUrls} />

	<ToolGrid hasCampaign={!!active} />

	<TvAccountForm
		error={errorFor('createDisplay')}
		created={form?.action === 'createDisplay' && 'success' in form}
	/>

	{#if active}
		<CharacterList characters={data.characters} />
	{/if}

	{#if data.campaigns.length > 0}
		<CampaignList
			campaigns={data.campaigns}
			activeId={data.activeId}
			{templateName}
			error={errorFor('activate')}
		/>
	{/if}

	<NewCampaignForm
		templates={data.templates}
		hasCampaign={!!active}
		campaignName={form?.action === 'create' && 'campaignName' in form ? form.campaignName : ''}
		error={errorFor('create')}
	/>
</div>

<style>
	.admin {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.admin {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}
</style>
