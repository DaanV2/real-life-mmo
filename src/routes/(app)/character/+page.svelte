<script lang="ts">
	import { resolve } from '$app/paths';
	import AbilityGrid from '#lib/components/character/AbilityGrid.svelte';
	import AbilityList from '#lib/components/character/AbilityList.svelte';
	import EffectList from '#lib/components/character/EffectList.svelte';
	import ResourcePanel from '#lib/components/character/ResourcePanel.svelte';
	import type { EffectError } from '#lib/domain/character/character.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { PageHeader, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const effectMessages: Record<EffectError, () => string> = {
		required: m.error_effect_required,
		too_long: m.error_effect_too_long,
		out_of_range: m.error_effect_out_of_range
	};
	const effectError = $derived(
		form && 'effectError' in form && form.effectError ? effectMessages[form.effectError]() : null
	);
</script>

<svelte:head><title>{m.nav_character()} · {m.app_name()}</title></svelte:head>

{#if data.sheet && data.template}
	{@const { sheet, template } = data}
	<div class="sheet">
		<ResourcePanel {sheet} {template} class="sheet__hero" />

		<EffectList effects={sheet.effects} effectNames={data.effectNames} error={effectError} />

		<AbilityGrid {template} attributes={sheet.attributes} stats={sheet.stats} />

		{#if sheet.abilities.length > 0}
			<AbilityList abilities={sheet.abilities} />
		{/if}
	</div>
{:else}
	<PageHeader title={m.nav_character()} />
	<Panel variant="inset">
		<p>{m.character_gm_note()} <a href={resolve('/(app)/admin')}>{m.nav_admin()}</a></p>
	</Panel>
{/if}

<style>
	.sheet {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.sheet {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}

		.sheet :global(.sheet__hero) {
			grid-row: span 2;
		}
	}
</style>
