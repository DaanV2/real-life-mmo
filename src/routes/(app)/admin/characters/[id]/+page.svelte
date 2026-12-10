<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { EffectError, SheetError } from '#lib/character.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/templates/index.ts';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const sheetErrors = $derived<Record<string, SheetError>>(
		form?.action === 'save' && 'errors' in form ? (form.errors ?? {}) : {}
	);
	const sheetMessages: Record<SheetError, () => string> = {
		required: m.sheet_error_required,
		too_long: m.sheet_error_too_long,
		out_of_range: m.sheet_error_out_of_range,
		not_a_number: m.sheet_error_not_a_number,
		too_many: m.sheet_error_too_many
	};
	const errorFor = (field: string) =>
		sheetErrors[field] ? sheetMessages[sheetErrors[field]]() : null;

	const effectMessages: Record<EffectError, () => string> = {
		required: m.error_effect_required,
		too_long: m.error_effect_too_long,
		out_of_range: m.error_effect_out_of_range
	};
	const effectError = $derived(
		form && 'effectError' in form && form.effectError ? effectMessages[form.effectError]() : null
	);
</script>

<svelte:head><title>{m.gm_edit_title({ name: data.name })} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back_to_admin()}</a></p>
<h1>{m.gm_edit_title({ name: data.name })}</h1>
<p>
	<a href={resolve('/(app)/admin/characters/[id]/inventory', { id: page.params.id! })}>
		{m.items_manage_inventory({ name: data.name })}
	</a>
</p>

<div class="edit">
	<Panel title={m.gm_edit_quick()} variant="accent">
		<ul class="quick">
			{#each data.template.resources as res (res.key)}
				{@const label = localize(res.label)}
				{@const value = data.character.resources[res.key] ?? { current: 0, max: 0 }}
				<li class="quick__row">
					<span class="quick__label">{label}</span>
					<form method="POST" action="?/adjust" use:enhance>
						<input type="hidden" name="resource" value={res.key} />
						<input type="hidden" name="delta" value="-1" />
						<Button
							type="submit"
							variant="secondary"
							aria-label={m.gm_edit_adjust_down({ name: label })}
						>
							−
						</Button>
					</form>
					<output class="quick__value">{value.current} / {value.max}</output>
					<form method="POST" action="?/adjust" use:enhance>
						<input type="hidden" name="resource" value={res.key} />
						<input type="hidden" name="delta" value="1" />
						<Button
							type="submit"
							variant="secondary"
							aria-label={m.gm_edit_adjust_up({ name: label })}
						>
							+
						</Button>
					</form>
				</li>
			{/each}
		</ul>
	</Panel>

	<Panel title={m.effects_title()}>
		{#if data.effects.length === 0}
			<p class="muted">{m.effects_none()}</p>
		{:else}
			<ul class="effect-list">
				{#each data.effects as effect (effect.id)}
					<li>
						<span>
							<strong>{effect.name}</strong>
							<span class="muted">
								{effect.roundsLeft === null
									? m.effects_until_removed()
									: m.effects_rounds({ rounds: effect.roundsLeft })}
							</span>
						</span>
						<form method="POST" action="?/removeEffect" use:enhance>
							<input type="hidden" name="effect_id" value={effect.id} />
							<Button
								type="submit"
								variant="ghost"
								aria-label={m.effects_remove({ name: effect.name })}
							>
								×
							</Button>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
		<form class="form" method="POST" action="?/applyEffect" use:enhance>
			<label>
				{m.effects_field_name()}
				<input name="effect_name" list="effect-names" required maxlength="30" />
			</label>
			<datalist id="effect-names">
				{#each data.effectNames as name (name)}<option value={name}></option>{/each}
			</datalist>
			<label>
				{m.effects_field_description()}
				<input name="effect_description" maxlength="300" />
			</label>
			<label>
				{m.effects_field_rounds()}
				<input name="effect_rounds" inputmode="numeric" pattern="[0-9]*" />
			</label>
			{#if effectError}<p class="form-error" role="alert">{effectError}</p>{/if}
			<Button type="submit">{m.effects_apply()}</Button>
		</form>
	</Panel>

	<Panel title={m.gm_edit_vitals()}>
		<!-- defaultValue, not value: live updates re-render this page while the GM is typing. -->
		<form
			class="form"
			method="POST"
			action="?/save"
			use:enhance={() =>
				async ({ update }) =>
					update({ reset: false })}
		>
			<label>
				{localize(data.template.speciesLabel)}
				<input name="species" required maxlength="40" defaultValue={data.character.species} />
				{#if errorFor('species')}<span class="field-error">{errorFor('species')}</span>{/if}
			</label>
			<label>
				{localize(data.template.classLabel)}
				<input name="class" required maxlength="40" defaultValue={data.character.className} />
				{#if errorFor('class')}<span class="field-error">{errorFor('class')}</span>{/if}
			</label>
			<label>
				{m.field_level()}
				<input
					name="level"
					type="number"
					required
					min="1"
					max="20"
					defaultValue={data.character.level}
				/>
				{#if errorFor('level')}<span class="field-error">{errorFor('level')}</span>{/if}
			</label>

			<div class="grid">
				{#each data.template.resources as res (res.key)}
					{@const label = localize(res.label)}
					{@const value = data.character.resources[res.key] ?? { current: 0, max: 0 }}
					<label>
						{m.gm_edit_current({ name: label })}
						<input
							name="res.{res.key}.current"
							type="number"
							required
							min="0"
							max="999"
							defaultValue={value.current}
						/>
						{#if errorFor(`res.${res.key}.current`)}
							<span class="field-error">{errorFor(`res.${res.key}.current`)}</span>
						{/if}
					</label>
					<label>
						{m.gm_edit_max({ name: label })}
						<input
							name="res.{res.key}"
							type="number"
							required
							min="0"
							max="999"
							defaultValue={value.max}
						/>
						{#if errorFor(`res.${res.key}`)}
							<span class="field-error">{errorFor(`res.${res.key}`)}</span>
						{/if}
					</label>
				{/each}
			</div>

			<div class="grid">
				{#each data.template.attributes as attr (attr.key)}
					<label>
						{localize(attr.label)}
						<input
							name="attr.{attr.key}"
							type="number"
							required
							min={attr.min}
							max={attr.max}
							defaultValue={data.character.attributes[attr.key] ?? attr.default}
						/>
						{#if errorFor(`attr.${attr.key}`)}
							<span class="field-error">{errorFor(`attr.${attr.key}`)}</span>
						{/if}
					</label>
				{/each}
				{#each data.template.stats as stat (stat.key)}
					<label>
						{localize(stat.label)}
						<input
							name="stat.{stat.key}"
							type="number"
							required
							min="-99"
							max="999"
							defaultValue={data.character.stats[stat.key] ?? stat.default}
						/>
						{#if errorFor(`stat.${stat.key}`)}
							<span class="field-error">{errorFor(`stat.${stat.key}`)}</span>
						{/if}
					</label>
				{/each}
			</div>

			{#if form?.action === 'save' && 'success' in form}
				<p role="status">{m.gm_edit_saved()}</p>
			{/if}
			<Button type="submit">{m.gm_edit_save()}</Button>
		</form>
	</Panel>
</div>

<style>
	.edit {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.edit {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.muted {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.quick,
	.effect-list {
		display: grid;
		gap: var(--space-2);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
	}

	.quick__row {
		display: grid;
		grid-template-columns: 1fr auto auto auto;
		align-items: center;
		gap: var(--space-2);
	}

	.quick__label {
		font-weight: 700;
	}

	.quick__value {
		min-width: 7ch;
		text-align: center;
		font-family: var(--font-display);
	}

	.effect-list li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		padding: var(--space-1) 0;
		border-bottom: 1px solid var(--color-border);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: var(--space-3);
	}
</style>
