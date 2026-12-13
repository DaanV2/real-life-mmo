<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { CombatState } from '#lib/server/combat.ts';
	import { edge } from '#lib/ui/motion.ts';
	import { smoothSize } from '#lib/ui/smooth-size.ts';

	interface Props {
		combat: CombatState;
		/** The combatant whose turn just started (see `watchTurn`), or null. */
		arrived: string | null;
	}

	let { combat, arrived }: Props = $props();
</script>

<section
	class="initiative tv-plate"
	aria-label={m.display_initiative()}
	transition:edge|global={{ x: 6 }}
	use:smoothSize
>
	<header class="initiative__head">
		<span>{m.display_round({ round: combat.round })}</span>
		{#if combat.mode === 'spotlight'}
			<span class="initiative__fear">{m.display_fear({ fear: combat.fear })}</span>
		{/if}
	</header>
	<ol class="initiative__order">
		{#each combat.combatants as c (c.id)}
			{@const active = c.id === combat.activeCombatantId}
			<li
				class={['turn', active && 'turn--active', arrived === c.id && 'turn--arrived']}
				aria-current={active ? 'true' : undefined}
			>
				<span class="turn__name">{c.name}</span>
				{#if combat.mode === 'ordered'}<span class="turn__value">{c.initiative}</span>{/if}
				{#if active && combat.mode === 'spotlight'}
					<span class="turn__value">{m.display_spotlight()}</span>
				{/if}
			</li>
		{/each}
	</ol>
</section>

<style>
	.initiative {
		width: 100%;
		padding: 0.9cqw;
	}

	.initiative__head {
		display: flex;
		justify-content: space-between;
		margin-bottom: 0.6cqw;
		font-family: var(--font-display);
		font-size: 1.3cqw;
		font-weight: 600;
		color: var(--color-accent);
	}

	.initiative__fear {
		color: var(--color-hp);
	}

	.initiative__order {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.4cqw;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.turn {
		min-width: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.8cqw;
		padding: 0.4cqw 0.8cqw;
		border-radius: 0.7cqw;
		background: var(--color-surface-sunken);
		font-size: 1.25cqw;
	}

	.turn__name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.turn--active {
		background: var(--color-accent);
		box-shadow: 0 0 1.6cqw var(--color-glow);
		color: var(--color-text-inverse);
		font-weight: 700;
	}

	.turn--arrived {
		animation: turn-arrive 0.6s ease-out;
	}

	@keyframes turn-arrive {
		from {
			transform: scale(1.12);
			box-shadow: 0 0 0 0.5cqw var(--color-accent-strong);
		}
	}

	.turn__value {
		font-family: var(--font-display);
		font-weight: 600;
	}

	@media (prefers-reduced-motion: reduce) {
		.turn--arrived {
			animation: none;
		}
	}
</style>
