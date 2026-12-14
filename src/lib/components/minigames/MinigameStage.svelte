<script lang="ts">
	import {
		formatClock,
		secondsLeft,
		type MinigameParams,
		type MinigameResult
	} from '#lib/domain/minigame/minigame.ts';
	import { difficultyLabel, MINIGAMES, type MinigameKind } from '#lib/domain/minigame/registry.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { tick } from 'svelte';
	import { Button, Panel } from '#lib/ui/index.ts';
	import { MINIGAME_COMPONENTS } from './registry';

	interface Props {
		kind: MinigameKind;
		params: MinigameParams;
		seed: number;
		/** Called once, when the game reports a result, time runs out or the player gives up. */
		onfinish: (result: MinigameResult) => void;
	}

	let { kind, params, seed, onfinish }: Props = $props();

	// Everything a game has in common: the start screen, the countdown and "give up". The game
	// itself only plays and reports its result.
	const Game = $derived(MINIGAME_COMPONENTS[kind]);
	const definition = $derived(MINIGAMES[kind]);

	let startedAt = $state<number | null>(null);
	let now = $state(Date.now());
	let done = $state(false);

	const left = $derived(startedAt === null ? null : secondsLeft(params.timeLimit, startedAt, now));

	function finish(result: MinigameResult) {
		if (done) return;
		done = true;
		startedAt = null;
		onfinish(result);
	}

	$effect(() => {
		if (startedAt === null || params.timeLimit <= 0) return;
		const timer = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(timer);
	});

	$effect(() => {
		if (left === 0) finish({ outcome: 'failure' });
	});

	let game: HTMLElement | undefined = $state();

	async function start() {
		now = Date.now();
		startedAt = now;
		// The Start button is gone: put focus on the game, so Tab reaches its controls before Give up.
		await tick();
		game?.focus();
	}
</script>

<Panel>
	{#if startedAt === null}
		<p>{definition.description()}</p>
		<dl class="settings" aria-label={m.minigame_settings()}>
			<dt>{m.minigame_param_difficulty()}</dt>
			<dd>{difficultyLabel(params.difficulty)}</dd>
			<dt>{m.minigame_param_time_limit()}</dt>
			<dd>
				{params.timeLimit > 0
					? m.minigame_seconds({ count: params.timeLimit })
					: m.minigame_no_time_limit()}
			</dd>
		</dl>
		<Button onclick={start} disabled={done}>{m.minigame_start()}</Button>
	{:else}
		<div class="bar">
			{#if left !== null}
				<p class={['clock', left <= 10 && 'clock--low']}>
					<span class="muted">{m.minigame_time_left()}</span>
					<span role="timer">{formatClock(left)}</span>
				</p>
			{/if}
			<Button variant="ghost" onclick={() => finish({ outcome: 'failure' })}>
				{m.minigame_give_up()}
			</Button>
		</div>
		<div class="game" tabindex="-1" bind:this={game}>
			<Game {params} {seed} onfinish={finish} />
		</div>
	{/if}
</Panel>

<style>
	.settings {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-1) var(--space-4);
		margin: 0 0 var(--space-4);
	}

	.settings dt {
		font-family: var(--font-display);
		color: var(--color-text-muted);
	}

	.settings dd {
		margin: 0;
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin-bottom: var(--space-4);
	}

	.clock {
		display: flex;
		gap: var(--space-2);
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-lg);
		font-variant-numeric: tabular-nums;
	}

	.game:focus {
		outline: none;
	}

	.clock--low {
		color: var(--color-danger);
	}
</style>
