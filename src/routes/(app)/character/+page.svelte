<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import type { EffectError } from '#lib/character.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		attributeModifier,
		formatModifier,
		localize,
		proficiencyBonus
	} from '#lib/templates/index.ts';
	import { Bar, Button, Panel, Pips, PortraitFrame, Tooltip } from '#lib/ui/index.ts';
	import { pop } from '#lib/ui/motion.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const effectMessages: Record<EffectError, () => string> = {
		required: m.error_effect_required,
		too_long: m.error_effect_too_long,
		out_of_range: m.error_effect_out_of_range
	};
	const effectError = $derived(
		form && 'effectError' in form && form.effectError ? effectMessages[form.effectError]() : null
	);
</script>

<svelte:head><title>{m.nav_character()} · {m.app_name()}</title></svelte:head>

{#if data.sheet && data.template}
	{@const { sheet, template } = data}
	{@const proficiency = proficiencyBonus(template.proficiency, sheet.level)}
	<div class="sheet">
		<Panel variant="accent" class="sheet__hero">
			<div class="hero">
				<PortraitFrame src={sheet.portrait} name={sheet.name} size="var(--portrait-size)" />
				<div>
					<h1>{sheet.name}</h1>
					<p class="hero__meta">
						{m.character_meta({
							species: sheet.species,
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
							cue={res.key === template.resources[0].key}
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

		<Panel title={m.effects_title()}>
			{#if sheet.effects.length === 0}
				<p class="effects__empty">{m.effects_none()}</p>
			{:else}
				<ul class="effects">
					{#each sheet.effects as effect (effect.id)}
						<li transition:pop>
							<Tooltip
								text={[
									effect.description,
									effect.roundsLeft === null
										? m.effects_until_removed()
										: m.effects_rounds({ rounds: effect.roundsLeft })
								]
									.filter(Boolean)
									.join(' · ')}
							>
								<button
									type="button"
									class="effect"
									aria-label={m.effects_icon_fallback({ name: effect.name })}
								>
									{#if effect.icon}
										<img class="effect__icon" src={effect.icon} alt="" width="24" height="24" />
									{:else}
										<span class="effect__glyph" aria-hidden="true">
											{effect.name.charAt(0).toUpperCase()}
										</span>
									{/if}
									<span class="effect__name">{effect.name}</span>
									{#if effect.roundsLeft !== null}
										<span class="effect__rounds">{effect.roundsLeft}</span>
									{/if}
								</button>
							</Tooltip>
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
			<details class="add-effect">
				<summary class="add-effect__button">
					<Icon name="plus" size={20} />{m.effects_add()}
				</summary>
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
			</details>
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
							{#if ability.cost}<span class="chip">{ability.cost}</span>{/if}
							{#if ability.range}<span class="chip">{ability.range}</span>{/if}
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

	.hero > div:last-child {
		min-width: 0;
	}

	.hero h1 {
		margin: 0;
		font-size: clamp(var(--text-xl), 7vw, var(--text-2xl));
		overflow-wrap: anywhere;
	}

	.hero {
		--portrait-size: 96px;
	}

	@media (min-width: 768px) {
		.hero {
			--portrait-size: 128px;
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

	.effects {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.effects li {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}

	.add-effect {
		margin-top: var(--space-4);
	}

	/* A button-shaped disclosure, so it reads as an action and not a link. */
	.add-effect__button {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: 0 var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-2);
		color: var(--color-text);
		font-family: var(--font-display);
		font-weight: 600;
		cursor: pointer;
		list-style: none;
	}

	.add-effect__button::-webkit-details-marker {
		display: none;
	}

	.add-effect[open] .add-effect__button {
		margin-bottom: var(--space-4);
	}

	.add-effect__button :global(svg) {
		color: var(--color-accent);
	}

	.effects__empty {
		margin: 0;
		color: var(--color-text-muted);
	}

	.effect {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: 0 var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-pill);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		font: inherit;
		cursor: help;
	}

	.effect__glyph {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: var(--radius-pill);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 600;
	}

	.effect__icon {
		width: 24px;
		height: 24px;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.effect__rounds {
		font-family: var(--font-display);
		color: var(--color-accent);
	}

	.abilities {
		display: grid;
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chip {
		display: inline-block;
		margin-left: var(--space-2);
		padding: 0 var(--space-2);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-pill);
		font-size: var(--text-xs);
		color: var(--color-accent);
		vertical-align: 2px;
	}

	.abilities p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
</style>
