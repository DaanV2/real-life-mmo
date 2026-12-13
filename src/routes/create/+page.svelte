<script lang="ts">
	import { untrack } from 'svelte';
	import AbilitiesStep from '#lib/components/create/AbilitiesStep.svelte';
	import AttributesStep from '#lib/components/create/AttributesStep.svelte';
	import ClassStep from '#lib/components/create/ClassStep.svelte';
	import PortraitStep from '#lib/components/create/PortraitStep.svelte';
	import ReviewStep from '#lib/components/create/ReviewStep.svelte';
	import SpeciesStep from '#lib/components/create/SpeciesStep.svelte';
	import VitalsStep from '#lib/components/create/VitalsStep.svelte';
	import WizardShell from '#lib/components/create/WizardShell.svelte';
	import WizardStep from '#lib/components/create/WizardStep.svelte';
	import { defaultSheet, type Ability, type SheetError } from '#lib/domain/character/character.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		abilityFieldLabels,
		attributeModifier,
		formatModifier,
		localize
	} from '#lib/domain/template/index.ts';
	import { Button, Form } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// The form below holds every step; steps are only hidden, so all fields are submitted at once.
	const template = $derived(data.template);
	const abilityLabels = $derived(abilityFieldLabels(data.template));
	// Starting values only: the player's edits live in this state until the form is submitted.
	const sheet = $state(untrack(() => defaultSheet(data.template)));
	let abilities = $state<Ability[]>([]);
	let portrait = $state(untrack(() => data.portrait));
	let step = $state(0);
	let sections: (HTMLElement | undefined)[] = $state([]);

	const steps = [
		{ id: 'portrait', title: m.wizard_step_portrait },
		{ id: 'species', title: () => localize(template.speciesLabel) },
		{ id: 'class', title: () => localize(template.classLabel) },
		{ id: 'attributes', title: m.wizard_step_attributes },
		{ id: 'vitals', title: m.wizard_step_vitals },
		{ id: 'abilities', title: m.wizard_step_abilities },
		{ id: 'review', title: m.wizard_step_review }
	] as const;

	const errors = $derived<Record<string, SheetError>>(form?.errors ?? {});
	const errorMessages: Record<SheetError, () => string> = {
		required: m.sheet_error_required,
		too_long: m.sheet_error_too_long,
		out_of_range: m.sheet_error_out_of_range,
		not_a_number: m.sheet_error_not_a_number,
		too_many: m.sheet_error_too_many
	};
	const errorFor = (field: string) => (errors[field] ? errorMessages[errors[field]]() : null);

	/** Step that holds a field, so the wizard can jump to the first server-side error. */
	function stepOf(field: string): number {
		if (field === 'species') return 1;
		if (field === 'class' || field === 'level') return 2;
		if (field.startsWith('attr.')) return 3;
		if (field.startsWith('res.') || field.startsWith('stat.')) return 4;
		return 5;
	}

	$effect(() => {
		const first = Object.keys(errors)[0];
		if (first) step = stepOf(first);
	});

	/** Browser validation for the current step only, before moving on. */
	function next() {
		const fields = sections[step]?.querySelectorAll<HTMLInputElement>('input, select, textarea');
		for (const field of fields ?? []) {
			if (!field.checkValidity()) {
				field.reportValidity();
				return;
			}
		}
		step = Math.min(steps.length - 1, step + 1);
		sections[step]?.querySelector('h2')?.focus();
	}

	function back() {
		step = Math.max(0, step - 1);
		sections[step]?.querySelector('h2')?.focus();
	}

	const modifier = (key: string) => {
		const value = attributeModifier(template.modifier, sheet.attributes[key]);
		return value === null ? null : formatModifier(value);
	};
</script>

<svelte:head><title>{m.wizard_title()} · {m.app_name()}</title></svelte:head>

<WizardShell {steps} {step}>
	<Form reset={false} novalidate={false}>
		{#snippet children({ pending })}
			<WizardStep bind:element={sections[0]} active={step === 0} title={steps[0].title()}>
				<PortraitStep bind:portrait />
			</WizardStep>

			<WizardStep bind:element={sections[1]} active={step === 1} title={steps[1].title()}>
				<SpeciesStep {template} bind:species={sheet.species} {errorFor} />
			</WizardStep>

			<WizardStep bind:element={sections[2]} active={step === 2} title={steps[2].title()}>
				<ClassStep
					{template}
					bind:className={sheet.className}
					bind:level={sheet.level}
					{errorFor}
				/>
			</WizardStep>

			<WizardStep bind:element={sections[3]} active={step === 3} title={steps[3].title()}>
				<AttributesStep {template} bind:values={sheet.attributes} {modifier} {errorFor} />
			</WizardStep>

			<WizardStep bind:element={sections[4]} active={step === 4} title={steps[4].title()}>
				<VitalsStep
					{template}
					bind:resources={sheet.resources}
					bind:stats={sheet.stats}
					{errorFor}
				/>
			</WizardStep>

			<WizardStep bind:element={sections[5]} active={step === 5} title={steps[5].title()}>
				<AbilitiesStep bind:abilities labels={abilityLabels} {errorFor} />
			</WizardStep>

			<WizardStep bind:element={sections[6]} active={step === 6} title={steps[6].title()}>
				<ReviewStep
					{template}
					{sheet}
					{portrait}
					{modifier}
					hasErrors={Object.keys(errors).length > 0}
				/>
			</WizardStep>

			<div class="wizard__nav">
				{#if step > 0}
					<Button variant="ghost" onclick={back}>{m.wizard_back()}</Button>
				{/if}
				{#if step < steps.length - 1}
					<Button onclick={next}>
						{step === 0 && !portrait ? m.wizard_skip() : m.wizard_next()}
					</Button>
				{:else}
					<Button type="submit" disabled={pending}>{m.wizard_finish()}</Button>
				{/if}
			</div>
		{/snippet}
	</Form>
</WizardShell>

<style>
	.wizard__nav {
		display: flex;
		justify-content: space-between;
		gap: var(--space-3);
		margin-top: var(--space-3);
	}

	.wizard__nav :global(:only-child) {
		margin-left: auto;
	}
</style>
