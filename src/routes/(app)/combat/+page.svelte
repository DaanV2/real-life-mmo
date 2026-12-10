<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import CombatLog from '#lib/components/CombatLog.svelte';
	import TurnOrder from '#lib/components/TurnOrder.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/templates/index.ts';
	import { Bar, Button, Panel, Pips } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const state = $derived(data.state);
	const me = $derived(state?.combatants.find((c) => c.userId === data.userId));
	const myTurn = $derived(!!me && state?.activeCombatantId === me.id);
</script>

<svelte:head><title>{m.nav_combat()} · {m.app_name()}</title></svelte:head>

<h1>{m.nav_combat()}</h1>

{#if data.isGm}
	<Panel variant="inset">
		<p>
			{m.combat_gm_note()}
			<a href={resolve('/(app)/initiative')}>{m.nav_initiative()}</a>
		</p>
	</Panel>
{/if}

{#if myTurn}
	<div class="alert" role="status">
		{state?.mode === 'spotlight' ? m.combat_your_spotlight() : m.combat_your_turn()}
	</div>
{/if}

<div class="layout">
	<Panel
		class="area-turn"
		title={state?.active
			? `${m.initiative_order()} · ${m.initiative_round({ round: state.round })}`
			: m.initiative_order()}
	>
		{#if state?.active}
			<TurnOrder
				combatants={state.combatants}
				activeId={state.activeCombatantId}
				showInitiative={state.mode === 'ordered'}
			/>
			{#if state.mode === 'spotlight'}
				<p class="fear">{m.initiative_fear()}: <strong>{state.fear}</strong></p>
			{/if}
			{#if me && state.mode === 'spotlight'}
				<form method="POST" action="?/hand" use:enhance>
					<Button type="submit" variant="secondary">
						{me.queuedAt === null ? m.combat_raise_hand() : m.combat_lower_hand()}
					</Button>
				</form>
			{:else if !me && !data.isGm}
				<p class="muted">{m.combat_not_in_fight()}</p>
			{/if}
		{:else}
			<p class="muted">{m.initiative_none()}</p>
		{/if}
	</Panel>

	{#if data.template && !data.isGm}
		{@const template = data.template}
		<Panel title={m.combat_resources()} class="area-resources">
			<ul class="resources">
				{#each template.resources as res (res.key)}
					{@const value = data.resources[res.key] ?? { current: 0, max: 0 }}
					<li class="resource">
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
						<div class="buttons">
							<form method="POST" action="?/adjust" use:enhance>
								<input type="hidden" name="resource" value={res.key} />
								<input type="hidden" name="delta" value="-1" />
								<Button
									type="submit"
									variant="secondary"
									aria-label={m.combat_decrease_named({ name: localize(res.label) })}
								>
									−
								</Button>
							</form>
							<form method="POST" action="?/adjust" use:enhance>
								<input type="hidden" name="resource" value={res.key} />
								<input type="hidden" name="delta" value="1" />
								<Button
									type="submit"
									variant="secondary"
									aria-label={m.combat_increase_named({ name: localize(res.label) })}
								>
									+
								</Button>
							</form>
						</div>
					</li>
				{/each}
			</ul>
		</Panel>

		<Panel title={m.combat_abilities()} class="area-actions">
			{#if data.abilities.length === 0}
				<p class="muted">{m.combat_abilities_none()}</p>
			{:else}
				<ul class="abilities">
					{#each data.abilities as ability, i (i)}
						<li class="ability">
							<strong>{ability.name}</strong>
							{#if ability.cost}<span class="chip">{ability.cost}</span>{/if}
							{#if ability.range}<span class="chip">{ability.range}</span>{/if}
							{#if ability.description}<p>{ability.description}</p>{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</Panel>
	{/if}
</div>

{#if state}
	<div class="log"><CombatLog log={state.log} /></div>
{/if}

<style>
	.layout {
		display: grid;
		gap: var(--space-4);
		margin-bottom: var(--space-4);
	}

	/* Turn order and actions stack on the left, the resource controls sit beside them. */
	@media (min-width: 1024px) {
		.layout {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-areas:
				'turn resources'
				'actions resources';
			grid-template-rows: auto 1fr;
			align-items: start;
		}

		.layout :global(.area-turn) {
			grid-area: turn;
		}

		.layout :global(.area-resources) {
			grid-area: resources;
		}

		.layout :global(.area-actions) {
			grid-area: actions;
		}
	}

	.alert {
		margin-bottom: var(--space-4);
		padding: var(--space-4);
		border: 2px solid var(--color-accent);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		box-shadow: 0 0 24px -6px var(--color-glow);
		color: var(--color-accent);
		font-family: var(--font-display);
		font-size: var(--text-xl);
		text-align: center;
		animation: pulse 1.6s ease-in-out infinite;
	}

	@keyframes pulse {
		50% {
			box-shadow: 0 0 36px 0 var(--color-glow);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.alert {
			animation: none;
		}
	}

	.fear {
		margin: var(--space-3) 0;
	}

	.resources,
	.abilities {
		display: grid;
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.resource {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--space-3);
		align-items: center;
	}

	.buttons {
		display: flex;
		gap: var(--space-2);
	}

	.chip {
		display: inline-block;
		margin-left: var(--space-2);
		padding: 0 var(--space-2);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-pill);
		font-size: var(--text-xs);
		color: var(--color-accent);
	}

	.ability p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
</style>
