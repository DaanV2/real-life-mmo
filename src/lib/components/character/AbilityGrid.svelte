<script lang="ts">
	import {
		attributeModifier,
		formatModifier,
		localize,
		type RuleTemplate
	} from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel } from '#lib/ui/index.ts';

	interface Props {
		template: RuleTemplate;
		attributes: Record<string, number>;
		stats: Record<string, number>;
	}

	let { template, attributes, stats }: Props = $props();
</script>

<!-- Ability scores with their modifiers, followed by the free-entry stats. -->
<Panel title={m.wizard_step_attributes()}>
	<ul class="attributes">
		{#each template.attributes as attr (attr.key)}
			{@const value = attributes[attr.key] ?? attr.default}
			{@const mod = attributeModifier(template.modifier, value)}
			<li class="attribute">
				<span class="attribute__label">{attr.short ?? localize(attr.label)}</span>
				<span class="attribute__main">
					{template.modifier === 'dnd' || mod === null ? value : formatModifier(mod)}
				</span>
				{#if template.modifier === 'dnd' && mod !== null}
					<span class="attribute__mod">{formatModifier(mod)}</span>
				{/if}
			</li>
		{/each}
	</ul>
	<dl class="stats">
		{#each template.stats as stat (stat.key)}
			<div>
				<dt>{localize(stat.label)}</dt>
				<dd>{stats[stat.key] ?? stat.default}</dd>
			</div>
		{/each}
	</dl>
</Panel>

<style>
	.attributes {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: var(--space-3);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
	}

	.attribute {
		display: grid;
		justify-items: center;
		padding: var(--space-2) var(--space-1);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
	}

	.attribute__label {
		font-family: var(--font-display);
		font-size: var(--text-xs);
		color: var(--color-text-muted);
	}

	.attribute__main {
		font-family: var(--font-display);
		font-size: var(--text-2xl);
		font-weight: 600;
		line-height: 1.1;
	}

	.attribute__mod {
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-accent);
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		gap: var(--space-2);
		margin: 0;
	}

	.stats dt {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.stats dd {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-lg);
		font-weight: 600;
	}
</style>
