<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { templateErrorMessage, type TemplateActionError } from '#lib/domain/template/errors.ts';
	import { TEMPLATE_LIMITS, type TemplateInput } from '#lib/domain/template/custom.ts';
	import { Button, Panel, RESOURCE_COLORS } from '#lib/ui/index.ts';

	interface Props {
		initial: TemplateInput;
		error?: TemplateActionError | null;
	}

	let { initial, error = null }: Props = $props();

	// Starting values only: the GM's edits live in this state until the form is submitted.
	const draft = $state<TemplateInput>(untrack(() => structuredClone($state.snapshot(initial))));
	const payload = $derived(JSON.stringify(draft));

	const modifierLabels = {
		none: m.tpl_modifier_none,
		dnd: m.tpl_modifier_dnd,
		flat: m.tpl_modifier_flat
	};
	const proficiencyLabels = { none: m.tpl_proficiency_none, dnd: m.tpl_proficiency_dnd };
	const initiativeLabels = {
		ordered: m.tpl_initiative_ordered,
		spotlight: m.tpl_initiative_spotlight
	};
	const displayLabels = { bar: m.tpl_display_bar, pips: m.tpl_display_pips };
	const colorLabels: Record<string, () => string> = {
		hp: m.tpl_color_hp,
		mana: m.tpl_color_mana,
		stamina: m.tpl_color_stamina,
		hope: m.tpl_color_hope,
		stress: m.tpl_color_stress,
		armor: m.tpl_color_armor
	};

	function remove<T>(rows: T[], index: number) {
		rows.splice(index, 1);
	}
</script>

<form class="form editor" method="POST" action="?/save" use:enhance>
	<input type="hidden" name="payload" value={payload} />

	<Panel title={m.tpl_section_general()}>
		<div class="form">
			<label>
				{m.tpl_field_name()}
				<input bind:value={draft.name} required maxlength={TEMPLATE_LIMITS.name} />
			</label>
			<label>
				{m.tpl_field_modifier()}
				<select bind:value={draft.modifier}>
					{#each Object.entries(modifierLabels) as [value, label] (value)}
						<option {value}>{label()}</option>
					{/each}
				</select>
			</label>
			<label>
				{m.tpl_field_proficiency()}
				<select bind:value={draft.proficiency}>
					{#each Object.entries(proficiencyLabels) as [value, label] (value)}
						<option {value}>{label()}</option>
					{/each}
				</select>
			</label>
			<label>
				{m.tpl_field_initiative()}
				<select bind:value={draft.initiative}>
					{#each Object.entries(initiativeLabels) as [value, label] (value)}
						<option {value}>{label()}</option>
					{/each}
				</select>
			</label>
			<label>
				{m.tpl_field_species_label()}
				<input bind:value={draft.speciesLabel} required maxlength={TEMPLATE_LIMITS.label} />
			</label>
			<label>
				{m.tpl_field_class_label()}
				<input bind:value={draft.classLabel} required maxlength={TEMPLATE_LIMITS.label} />
			</label>
		</div>
	</Panel>

	<Panel title={m.tpl_section_attributes()}>
		<div class="rows">
			{#each draft.attributes as attr, i (i)}
				<fieldset class="row" aria-label={m.tpl_attribute_n({ n: i + 1 })}>
					<legend>{m.tpl_attribute_n({ n: i + 1 })}</legend>
					<label>
						{m.tpl_field_label()}
						<input bind:value={attr.label} required maxlength={TEMPLATE_LIMITS.label} />
					</label>
					<label>
						{m.tpl_field_short()}
						<input bind:value={attr.short} maxlength={TEMPLATE_LIMITS.short} />
					</label>
					<div class="row__numbers">
						<label>
							{m.tpl_field_min()}
							<input type="number" bind:value={attr.min} required step="1" />
						</label>
						<label>
							{m.tpl_field_max()}
							<input type="number" bind:value={attr.max} required step="1" />
						</label>
						<label>
							{m.tpl_field_default()}
							<input type="number" bind:value={attr.default} required step="1" />
						</label>
					</div>
					<Button variant="ghost" onclick={() => remove(draft.attributes, i)}>
						{m.tpl_remove()}
					</Button>
				</fieldset>
			{/each}
		</div>
		{#if draft.attributes.length < TEMPLATE_LIMITS.attributes}
			<Button
				variant="secondary"
				onclick={() =>
					draft.attributes.push({ key: '', label: '', short: '', min: 1, max: 20, default: 10 })}
			>
				{m.tpl_add_attribute()}
			</Button>
		{/if}
	</Panel>

	<Panel title={m.tpl_section_resources()}>
		<div class="rows">
			{#each draft.resources as res, i (i)}
				<fieldset class="row" aria-label={m.tpl_resource_n({ n: i + 1 })}>
					<legend>{m.tpl_resource_n({ n: i + 1 })}</legend>
					<label>
						{m.tpl_field_label()}
						<input bind:value={res.label} required maxlength={TEMPLATE_LIMITS.label} />
					</label>
					<div class="row__numbers">
						<label>
							{m.tpl_field_display()}
							<select bind:value={res.display}>
								{#each Object.entries(displayLabels) as [value, label] (value)}
									<option {value}>{label()}</option>
								{/each}
							</select>
						</label>
						<label>
							{m.tpl_field_color()}
							<select bind:value={res.color}>
								{#each RESOURCE_COLORS as color (color)}
									<option value={color}>{colorLabels[color]()}</option>
								{/each}
							</select>
						</label>
						<label>
							{m.tpl_field_default_max()}
							<input type="number" bind:value={res.defaultMax} required min="1" step="1" />
						</label>
					</div>
					<label class="checkbox">
						<input type="checkbox" bind:checked={res.startsEmpty} />
						{m.tpl_field_starts_empty()}
					</label>
					<Button variant="ghost" onclick={() => remove(draft.resources, i)}>
						{m.tpl_remove()}
					</Button>
				</fieldset>
			{/each}
		</div>
		{#if draft.resources.length < TEMPLATE_LIMITS.resources}
			<Button
				variant="secondary"
				onclick={() =>
					draft.resources.push({
						key: '',
						label: '',
						display: 'bar',
						color: 'hp',
						defaultMax: 10,
						startsEmpty: false
					})}
			>
				{m.tpl_add_resource()}
			</Button>
		{/if}
	</Panel>

	<Panel title={m.tpl_section_stats()}>
		<p class="hint">{m.tpl_stats_hint()}</p>
		<div class="rows">
			{#each draft.stats as stat, i (i)}
				<fieldset class="row" aria-label={m.tpl_stat_n({ n: i + 1 })}>
					<legend>{m.tpl_stat_n({ n: i + 1 })}</legend>
					<label>
						{m.tpl_field_label()}
						<input bind:value={stat.label} required maxlength={TEMPLATE_LIMITS.label} />
					</label>
					<label>
						{m.tpl_field_default()}
						<input type="number" bind:value={stat.default} required step="1" />
					</label>
					<Button variant="ghost" onclick={() => remove(draft.stats, i)}>
						{m.tpl_remove()}
					</Button>
				</fieldset>
			{/each}
		</div>
		{#if draft.stats.length < TEMPLATE_LIMITS.stats}
			<Button
				variant="secondary"
				onclick={() => draft.stats.push({ key: '', label: '', default: 0 })}
			>
				{m.tpl_add_stat()}
			</Button>
		{/if}
	</Panel>

	<Panel title={m.tpl_section_abilities()}>
		<p class="hint">{m.tpl_abilities_hint()}</p>
		<div class="form">
			<label>
				{m.tpl_field_ability_cost()}
				<input bind:value={draft.abilityCost} maxlength={TEMPLATE_LIMITS.label} />
			</label>
			<label>
				{m.tpl_field_ability_range()}
				<input bind:value={draft.abilityRange} maxlength={TEMPLATE_LIMITS.label} />
			</label>
		</div>
	</Panel>

	<Panel title={m.tpl_section_suggestions()}>
		<p class="hint">{m.tpl_suggestions_hint()}</p>
		<div class="form">
			<label>
				{m.tpl_field_species_suggestions()}
				<textarea bind:value={draft.species} rows="4"></textarea>
			</label>
			<label>
				{m.tpl_field_class_suggestions()}
				<textarea bind:value={draft.classes} rows="4"></textarea>
			</label>
		</div>
	</Panel>

	{#if error}<p class="form-error" role="alert">{templateErrorMessage(error)}</p>{/if}
	<div class="actions">
		<Button type="submit">{m.tpl_save()}</Button>
		<a href={resolve('/(app)/admin/templates')}>{m.tpl_cancel()}</a>
	</div>
</form>

<style>
	.editor {
		max-width: 48rem;
	}

	.rows {
		display: grid;
		gap: var(--space-4);
		margin-bottom: var(--space-4);
	}

	.row {
		display: grid;
		gap: var(--space-3);
		justify-items: start;
	}

	.row > label,
	.row__numbers {
		justify-self: stretch;
	}

	.row__numbers {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
		gap: var(--space-3);
	}

	.hint {
		margin: 0 0 var(--space-3);
		color: var(--color-text-muted);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-4);
	}
</style>
