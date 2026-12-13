<script lang="ts">
	import {
		formatModifier,
		localize,
		proficiencyBonus,
		type RuleTemplate
	} from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { NumberInput } from '#lib/ui/index.ts';

	interface Props {
		template: RuleTemplate;
		className: string;
		level: number;
		errorFor: (field: string) => string | null;
	}

	let { template, className = $bindable(), level = $bindable(), errorFor }: Props = $props();

	const proficiency = $derived(proficiencyBonus(template.proficiency, level));
</script>

<label>
	{localize(template.classLabel)}
	<input
		name="class"
		list="class-suggestions"
		required
		maxlength="40"
		bind:value={className}
		aria-invalid={!!errorFor('class')}
	/>
	{#if errorFor('class')}<span class="field-error">{errorFor('class')}</span>{/if}
</label>
<datalist id="class-suggestions">
	{#each template.suggestions.classes as option (option)}<option value={option}></option>{/each}
</datalist>
<!-- Separate label: a wrapping <label> would forward taps on its text to the − button. -->
<div class="field">
	<label for="level">{m.field_level()}</label>
	<NumberInput
		id="level"
		name="level"
		required
		min={1}
		max={20}
		bind:value={level}
		decreaseLabel={m.stepper_decrease({ name: m.field_level() })}
		increaseLabel={m.stepper_increase({ name: m.field_level() })}
	/>
	{#if errorFor('level')}<span class="field-error">{errorFor('level')}</span>{/if}
</div>
{#if proficiency !== null}
	<p class="derived">{m.wizard_proficiency({ bonus: formatModifier(proficiency) })}</p>
{/if}

<style>
	.derived {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-md);
		font-weight: 600;
		color: var(--color-accent);
	}

	.field-error {
		font-family: var(--font-body);
		font-size: var(--text-sm);
		color: var(--color-danger);
	}
</style>
