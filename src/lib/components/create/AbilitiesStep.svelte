<script lang="ts">
	import { ABILITIES_MAX, type Ability } from '#lib/domain/character/character.ts';
	import type { abilityFieldLabels } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/ui/index.ts';

	interface Props {
		abilities: Ability[];
		/** Labels for cost and range; null when the template has no such field. */
		labels: ReturnType<typeof abilityFieldLabels>;
		errorFor: (field: string) => string | null;
	}

	let { abilities = $bindable(), labels, errorFor }: Props = $props();
</script>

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
			{#if labels.cost !== null}
				<label>
					{labels.cost}
					<input name="ability.cost" maxlength="40" bind:value={ability.cost} />
				</label>
			{:else}
				<input type="hidden" name="ability.cost" value="" />
			{/if}
			{#if labels.range !== null}
				<label>
					{labels.range}
					<input name="ability.range" maxlength="40" bind:value={ability.range} />
				</label>
			{:else}
				<input type="hidden" name="ability.range" value="" />
			{/if}
		</div>
		<label>
			{m.field_ability_description()}
			<textarea name="ability.description" rows="3" maxlength="300" bind:value={ability.description}
			></textarea>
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

<style>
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

	.field-error {
		font-family: var(--font-body);
		font-size: var(--text-sm);
		color: var(--color-danger);
	}
</style>
