<script lang="ts">
	import type { CharacterSheet } from '#lib/domain/character/character.ts';
	import { localize, type RuleTemplate } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { NumberInput } from '#lib/ui/index.ts';

	interface Props {
		template: RuleTemplate;
		resources: CharacterSheet['resources'];
		stats: CharacterSheet['stats'];
		errorFor: (field: string) => string | null;
	}

	let { template, resources = $bindable(), stats = $bindable(), errorFor }: Props = $props();
</script>

<p class="hint">{m.wizard_vitals_hint()}</p>
<div class="grid">
	{#each template.resources as res (res.key)}
		{@const label = m.wizard_resource_max({ name: localize(res.label) })}
		<div class="field">
			<label for="res-{res.key}">{label}</label>
			<NumberInput
				id="res-{res.key}"
				name="res.{res.key}"
				required
				min={0}
				max={999}
				bind:value={resources[res.key].max}
				decreaseLabel={m.stepper_decrease({ name: label })}
				increaseLabel={m.stepper_increase({ name: label })}
			/>
			{#if errorFor(`res.${res.key}`)}
				<span class="field-error">{errorFor(`res.${res.key}`)}</span>
			{/if}
		</div>
	{/each}
	{#each template.stats as stat (stat.key)}
		{@const label = localize(stat.label)}
		<div class="field">
			<label for="stat-{stat.key}">{label}</label>
			<NumberInput
				id="stat-{stat.key}"
				name="stat.{stat.key}"
				required
				min={-99}
				max={999}
				bind:value={stats[stat.key]}
				decreaseLabel={m.stepper_decrease({ name: label })}
				increaseLabel={m.stepper_increase({ name: label })}
			/>
			{#if errorFor(`stat.${stat.key}`)}
				<span class="field-error">{errorFor(`stat.${stat.key}`)}</span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--space-4) var(--space-3);
	}

	.field-error {
		font-family: var(--font-body);
		font-size: var(--text-sm);
		color: var(--color-danger);
	}
</style>
