<script lang="ts">
	import { localize, type RuleTemplate } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { NumberInput } from '#lib/ui/index.ts';

	interface Props {
		template: RuleTemplate;
		values: Record<string, number>;
		/** Formatted modifier of an attribute, if the template derives one. */
		modifier: (key: string) => string | null;
		errorFor: (field: string) => string | null;
	}

	let { template, values = $bindable(), modifier, errorFor }: Props = $props();
</script>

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
				bind:value={values[attr.key]}
				decreaseLabel={m.stepper_decrease({ name: label })}
				increaseLabel={m.stepper_increase({ name: label })}
			/>
			{#if errorFor(`attr.${attr.key}`)}
				<span class="field-error">{errorFor(`attr.${attr.key}`)}</span>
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

	.stat__mod {
		margin-left: var(--space-2);
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-accent);
	}

	.field-error {
		font-family: var(--font-body);
		font-size: var(--text-sm);
		color: var(--color-danger);
	}
</style>
