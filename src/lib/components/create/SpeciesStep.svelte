<script lang="ts">
	import { localize, type RuleTemplate } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		template: RuleTemplate;
		species: string;
		errorFor: (field: string) => string | null;
	}

	let { template, species = $bindable(), errorFor }: Props = $props();
</script>

<label>
	{localize(template.speciesLabel)}
	<input
		name="species"
		list="species-suggestions"
		required
		maxlength="40"
		bind:value={species}
		aria-invalid={!!errorFor('species')}
	/>
	{#if errorFor('species')}<span class="field-error">{errorFor('species')}</span>{/if}
</label>
<datalist id="species-suggestions">
	{#each template.suggestions.species as option (option)}<option value={option}></option>{/each}
</datalist>
<p class="hint">{m.wizard_free_text_hint()}</p>

<style>
	.field-error {
		font-family: var(--font-body);
		font-size: var(--text-sm);
		color: var(--color-danger);
	}
</style>
