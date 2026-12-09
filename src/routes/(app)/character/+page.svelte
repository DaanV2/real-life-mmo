<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import {
		attributeModifier,
		formatModifier,
		localize,
		proficiencyBonus
	} from '#lib/templates/index.ts';
	import { Bar, Panel, Pips } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.nav_character()} · {m.app_name()}</title></svelte:head>

{#if data.sheet && data.template}
	{@const { sheet, template } = data}
	{@const proficiency = proficiencyBonus(template.proficiency, sheet.level)}
	<div class="sheet">
		<Panel variant="accent" class="sheet__hero">
			<div class="hero">
				<div class="hero__portrait">
					{#if sheet.portrait}
						<img src={sheet.portrait} alt="" width="128" height="128" />
					{:else}
						<span aria-hidden="true">?</span>
					{/if}
				</div>
				<div>
					<h1>{sheet.name}</h1>
					<p class="hero__meta">
						{sheet.species} · {m.wizard_class_level({
							className: sheet.className,
							level: sheet.level
						})}
					</p>
					{#if proficiency !== null}
						<p class="hero__meta">{m.wizard_proficiency({ bonus: formatModifier(proficiency) })}</p>
					{/if}
				</div>
			</div>
			<div class="resources">
				{#each template.resources as res (res.key)}
					{@const value = sheet.resources[res.key] ?? { current: 0, max: 0 }}
					{#if res.display === 'bar'}
						<Bar
							label={localize(res.label)}
							value={value.current}
							max={value.max}
							color={res.color}
						/>
					{:else}
						<Pips
							label={localize(res.label)}
							value={value.current}
							max={value.max}
							color={res.color}
						/>
					{/if}
				{/each}
			</div>
		</Panel>

		<Panel title={m.wizard_step_attributes()}>
			<ul class="attributes">
				{#each template.attributes as attr (attr.key)}
					{@const value = sheet.attributes[attr.key] ?? attr.default}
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
						<dd>{sheet.stats[stat.key] ?? stat.default}</dd>
					</div>
				{/each}
			</dl>
		</Panel>

		{#if sheet.abilities.length > 0}
			<Panel title={m.wizard_step_abilities()}>
				<ul class="abilities">
					{#each sheet.abilities as ability, i (i)}
						<li>
							<strong>{ability.name}</strong>
							{#if ability.cost || ability.range}
								<span class="abilities__meta">
									{[ability.cost, ability.range].filter(Boolean).join(' · ')}
								</span>
							{/if}
							{#if ability.description}<p>{ability.description}</p>{/if}
						</li>
					{/each}
				</ul>
			</Panel>
		{/if}
	</div>
{:else}
	<h1>{m.nav_character()}</h1>
	<Panel variant="inset">
		<p>{m.character_gm_note()} <a href={resolve('/(app)/admin')}>{m.nav_admin()}</a></p>
	</Panel>
{/if}

<style>
	.sheet {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.sheet {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}

		.sheet :global(.sheet__hero) {
			grid-row: span 2;
		}
	}

	.hero {
		display: flex;
		gap: var(--space-4);
		align-items: center;
		margin-bottom: var(--space-4);
	}

	.hero h1 {
		margin: 0;
	}

	.hero__portrait {
		display: grid;
		place-items: center;
		flex: none;
		width: 96px;
		height: 96px;
		background: var(--color-surface-sunken);
		font-family: var(--font-pixel);
		font-size: var(--text-2xl);
		color: var(--color-text-dim);
	}

	.hero__portrait img {
		width: 100%;
		height: 100%;
	}

	@media (min-width: 768px) {
		.hero__portrait {
			width: 128px;
			height: 128px;
		}
	}

	.hero__meta {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}

	.resources {
		display: grid;
		gap: var(--space-3);
	}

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
		padding: var(--space-2);
		background: var(--color-surface-sunken);
	}

	.attribute__label {
		font-family: var(--font-pixel);
		font-size: var(--text-xs);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	.attribute__main {
		font-family: var(--font-pixel);
		font-size: var(--text-xl);
	}

	.attribute__mod {
		font-size: var(--text-sm);
		color: var(--color-accent-strong);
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
		font-family: var(--font-pixel);
		font-size: var(--text-lg);
	}

	.abilities {
		display: grid;
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.abilities__meta {
		margin-left: var(--space-2);
		font-size: var(--text-sm);
		color: var(--color-accent);
	}

	.abilities p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
</style>
