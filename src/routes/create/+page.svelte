<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import PortraitCapture from '#lib/components/PortraitCapture.svelte';
	import { ABILITIES_MAX, defaultSheet, type Ability, type SheetError } from '#lib/character.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		abilityFieldLabels,
		attributeModifier,
		formatModifier,
		localize,
		proficiencyBonus
	} from '#lib/templates/index.ts';
	import { Button, NumberInput, Panel } from '#lib/ui/index.ts';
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
	let pending = $state(false);
	let sections: HTMLElement[] = $state([]);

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
	const proficiency = $derived(proficiencyBonus(template.proficiency, sheet.level));
</script>

<svelte:head><title>{m.wizard_title()} · {m.app_name()}</title></svelte:head>

<main class="wizard">
	<p class="wizard__brand">{m.app_name()}</p>
	<Panel title={m.wizard_title()} variant="accent" class="wizard__panel">
		<ol class="steps" aria-label={m.wizard_progress()}>
			{#each steps as s, i (s.id)}
				<li
					class={[
						'steps__item',
						i === step && 'steps__item--current',
						i < step && 'steps__item--done'
					]}
					aria-current={i === step ? 'step' : undefined}
				>
					<span class="visually-hidden">{s.title()}</span>
				</li>
			{/each}
		</ol>
		<p class="steps__label">{m.wizard_step_of({ current: step + 1, total: steps.length })}</p>

		<form
			class="form"
			method="POST"
			novalidate={false}
			use:enhance={() => {
				pending = true;
				return async ({ update }) => {
					await update({ reset: false });
					pending = false;
				};
			}}
		>
			<section bind:this={sections[0]} hidden={step !== 0}>
				<h2 tabindex="-1">{m.wizard_step_portrait()}</h2>
				<p>{m.wizard_portrait_intro()}</p>
				<PortraitCapture current={portrait} onsaved={(url: string) => (portrait = url)} />
			</section>

			<section bind:this={sections[1]} hidden={step !== 1}>
				<h2 tabindex="-1">{localize(template.speciesLabel)}</h2>
				<label>
					{localize(template.speciesLabel)}
					<input
						name="species"
						list="species-suggestions"
						required
						maxlength="40"
						bind:value={sheet.species}
						aria-invalid={!!errors.species}
					/>
					{#if errorFor('species')}<span class="field-error">{errorFor('species')}</span>{/if}
				</label>
				<datalist id="species-suggestions">
					{#each template.suggestions.species as option (option)}<option value={option}
						></option>{/each}
				</datalist>
				<p class="hint">{m.wizard_free_text_hint()}</p>
			</section>

			<section bind:this={sections[2]} hidden={step !== 2}>
				<h2 tabindex="-1">{localize(template.classLabel)}</h2>
				<label>
					{localize(template.classLabel)}
					<input
						name="class"
						list="class-suggestions"
						required
						maxlength="40"
						bind:value={sheet.className}
						aria-invalid={!!errors.class}
					/>
					{#if errorFor('class')}<span class="field-error">{errorFor('class')}</span>{/if}
				</label>
				<datalist id="class-suggestions">
					{#each template.suggestions.classes as option (option)}<option value={option}
						></option>{/each}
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
						bind:value={sheet.level}
						decreaseLabel={m.stepper_decrease({ name: m.field_level() })}
						increaseLabel={m.stepper_increase({ name: m.field_level() })}
					/>
					{#if errorFor('level')}<span class="field-error">{errorFor('level')}</span>{/if}
				</div>
				{#if proficiency !== null}
					<p class="derived">{m.wizard_proficiency({ bonus: formatModifier(proficiency) })}</p>
				{/if}
			</section>

			<section bind:this={sections[3]} hidden={step !== 3}>
				<h2 tabindex="-1">{m.wizard_step_attributes()}</h2>
				<div class="grid">
					{#each template.attributes as attr (attr.key)}
						{@const label = localize(attr.label)}
						<div class="field">
							<label for="attr-{attr.key}">
								{label}
								{#if modifier(attr.key) !== null && template.modifier !== 'flat'}
									<output class="stat__mod" aria-label={m.wizard_modifier()}>
										{modifier(attr.key)}
									</output>
								{/if}
							</label>
							<NumberInput
								id="attr-{attr.key}"
								name="attr.{attr.key}"
								required
								min={attr.min}
								max={attr.max}
								bind:value={sheet.attributes[attr.key]}
								decreaseLabel={m.stepper_decrease({ name: label })}
								increaseLabel={m.stepper_increase({ name: label })}
							/>
							{#if errorFor(`attr.${attr.key}`)}
								<span class="field-error">{errorFor(`attr.${attr.key}`)}</span>
							{/if}
						</div>
					{/each}
				</div>
			</section>

			<section bind:this={sections[4]} hidden={step !== 4}>
				<h2 tabindex="-1">{m.wizard_step_vitals()}</h2>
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
								bind:value={sheet.resources[res.key].max}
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
								bind:value={sheet.stats[stat.key]}
								decreaseLabel={m.stepper_decrease({ name: label })}
								increaseLabel={m.stepper_increase({ name: label })}
							/>
							{#if errorFor(`stat.${stat.key}`)}
								<span class="field-error">{errorFor(`stat.${stat.key}`)}</span>
							{/if}
						</div>
					{/each}
				</div>
			</section>

			<section bind:this={sections[5]} hidden={step !== 5}>
				<h2 tabindex="-1">{m.wizard_step_abilities()}</h2>
				<p class="hint">{m.wizard_abilities_hint()}</p>
				{#each abilities as ability, i (i)}
					<fieldset class="ability">
						<legend>{m.wizard_ability_n({ n: i + 1 })}</legend>
						<label>
							{m.field_ability_name()}
							<input name="ability.name" required maxlength="40" bind:value={ability.name} />
							{#if errorFor(`ability.${i}.name`)}
								<span class="field-error">{errorFor(`ability.${i}.name`)}</span>
							{/if}
						</label>
						<div class="ability__row">
							{#if abilityLabels.cost !== null}
								<label>
									{abilityLabels.cost}
									<input name="ability.cost" maxlength="40" bind:value={ability.cost} />
								</label>
							{:else}
								<input type="hidden" name="ability.cost" value="" />
							{/if}
							{#if abilityLabels.range !== null}
								<label>
									{abilityLabels.range}
									<input name="ability.range" maxlength="40" bind:value={ability.range} />
								</label>
							{:else}
								<input type="hidden" name="ability.range" value="" />
							{/if}
						</div>
						<label>
							{m.field_ability_description()}
							<textarea
								name="ability.description"
								rows="3"
								maxlength="300"
								bind:value={ability.description}></textarea>
						</label>
						<Button variant="ghost" onclick={() => abilities.splice(i, 1)}>
							{m.wizard_ability_remove()}
						</Button>
					</fieldset>
				{/each}
				{#if abilities.length < ABILITIES_MAX}
					<Button
						variant="secondary"
						onclick={() => abilities.push({ name: '', cost: '', range: '', description: '' })}
					>
						{m.wizard_ability_add()}
					</Button>
				{/if}
				{#if errorFor('abilities')}<p class="form-error">{errorFor('abilities')}</p>{/if}
			</section>

			<section bind:this={sections[6]} hidden={step !== 6}>
				<h2 tabindex="-1">{m.wizard_step_review()}</h2>
				<div class="review">
					{#if portrait}<img src={portrait} alt="" width="96" height="96" />{/if}
					<dl>
						<dt>{localize(template.speciesLabel)}</dt>
						<dd>{sheet.species}</dd>
						<dt>{localize(template.classLabel)}</dt>
						<dd>{m.wizard_class_level({ className: sheet.className, level: sheet.level })}</dd>
						{#each template.attributes as attr (attr.key)}
							<dt>{localize(attr.label)}</dt>
							<dd>
								{sheet.attributes[attr.key]}
								{#if template.modifier === 'dnd'}({modifier(attr.key)}){/if}
							</dd>
						{/each}
					</dl>
				</div>
				{#if Object.keys(errors).length > 0}
					<p class="form-error" role="alert">{m.wizard_has_errors()}</p>
				{/if}
			</section>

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
		</form>
	</Panel>
</main>

<style>
	.wizard {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: var(--space-4);
		min-height: 100dvh;
		padding: var(--space-5) var(--space-4);
	}

	.wizard__brand {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-lg);
		color: var(--color-text-muted);
	}

	.wizard :global(.wizard__panel) {
		width: min(100%, 560px);
	}

	section {
		display: grid;
		gap: var(--space-3);
	}

	section[hidden] {
		display: none;
	}

	h2:focus {
		outline: none;
	}

	.steps {
		display: flex;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.steps__item {
		flex: 1;
		height: 4px;
		border-radius: var(--radius-pill);
		background: var(--color-surface-sunken);
		transition: background 0.2s;
	}

	.steps__item--done {
		background: color-mix(in srgb, var(--color-accent) 45%, transparent);
	}

	.steps__item--current {
		background: var(--color-accent);
		box-shadow: 0 0 10px var(--color-glow);
	}

	.steps__label {
		margin: var(--space-2) 0 var(--space-3);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--space-4) var(--space-3);
	}

	.stat__mod,
	.derived {
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-accent);
	}

	.stat__mod {
		margin-left: var(--space-2);
	}

	.derived {
		margin: 0;
		font-size: var(--text-md);
	}

	.ability {
		display: grid;
		gap: var(--space-2);
	}

	.ability__row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-2);
	}

	textarea {
		resize: vertical;
	}

	.review {
		display: flex;
		gap: var(--space-4);
		align-items: start;
	}

	.review dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-1) var(--space-3);
		margin: 0;
	}

	.review dt {
		color: var(--color-text-muted);
	}

	.review dd {
		margin: 0;
	}

	.field-error {
		font-family: var(--font-body);
		font-size: var(--text-sm);
		color: var(--color-danger);
	}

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
