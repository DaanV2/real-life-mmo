<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { CombatantView } from '#lib/initiative.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { watchTurn } from '#lib/turn-cue.svelte.ts';

	interface Props {
		combatants: CombatantView[];
		activeId: string | null;
		/** Shown as a badge next to the active combatant (turn or spotlight). */
		showInitiative?: boolean;
		/** Extra controls for one row (the GM's buttons). */
		controls?: Snippet<[CombatantView]>;
	}

	let { combatants, activeId, showInitiative = true, controls }: Props = $props();

	const turn = watchTurn(() => activeId);
</script>

{#if combatants.length === 0}
	<p class="empty">{m.initiative_order_empty()}</p>
{:else}
	<ol class="order" aria-label={m.initiative_order()}>
		{#each combatants as combatant (combatant.id)}
			{@const active = combatant.id === activeId}
			<li
				class={['row', active && 'row--active', turn.arrived === combatant.id && 'row--arrived']}
				aria-current={active ? 'true' : undefined}
			>
				<div class="who">
					{#if combatant.portrait}
						<img class="portrait" src={combatant.portrait} alt="" width="40" height="40" />
					{:else}
						<span class="portrait portrait--glyph" aria-hidden="true">
							{combatant.name.charAt(0).toUpperCase()}
						</span>
					{/if}
					<span class="name">{combatant.name}</span>
					{#if showInitiative}<span class="value">{combatant.initiative}</span>{/if}
					{#if active}<span class="badge">{m.initiative_active()}</span>{/if}
					{#if combatant.queuedAt !== null}
						<span class="badge badge--hand">{m.initiative_hand_raised()}</span>
					{/if}
				</div>
				{#if controls}
					<div class="controls">{@render controls(combatant)}</div>
				{/if}
			</li>
		{/each}
	</ol>
{/if}

<style>
	.empty {
		margin: 0;
		color: var(--color-text-muted);
	}

	.order {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
	}

	.row--active {
		border-color: var(--color-accent);
		box-shadow: 0 0 18px -6px var(--color-glow);
	}

	/* The new active combatant snaps in with a bright edge; reduced motion zeroes it (tokens.css). */
	.row--arrived {
		animation: row-arrive 0.6s steps(6);
	}

	@keyframes row-arrive {
		from {
			transform: scale(1.04);
			box-shadow: 0 0 28px 2px var(--color-accent);
		}
	}

	.who {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-2);
		min-width: 0;
	}

	.portrait {
		flex: none;
		width: 40px;
		height: 40px;
		object-fit: cover;
	}

	.portrait--glyph {
		display: grid;
		place-items: center;
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
		font-weight: 700;
	}

	.value {
		font-family: var(--font-display);
		color: var(--color-accent);
	}

	.badge {
		padding: 0 var(--space-2);
		border: 1px solid var(--color-accent);
		border-radius: var(--radius-pill);
		font-size: var(--text-xs);
		color: var(--color-accent);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		align-items: end;
	}
</style>
