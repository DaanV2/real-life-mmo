<script lang="ts">
	import type { CharacterSheet } from '#lib/domain/character/character.ts';
	import { localize, type RuleTemplate } from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { FormError } from '#lib/ui/index.ts';

	interface Props {
		template: RuleTemplate;
		sheet: CharacterSheet;
		portrait: string | null;
		modifier: (key: string) => string | null;
		/** The server rejected some fields. */
		hasErrors: boolean;
	}

	let { template, sheet, portrait, modifier, hasErrors }: Props = $props();
</script>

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
<FormError message={hasErrors ? m.wizard_has_errors() : null} />

<style>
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
</style>
