<script lang="ts">
	// The reference minigame: copy this file to start a new one (see docs/development/minigames.md).
	import { hitsPin, lockpickPins, markerPosition } from '#lib/domain/minigame/kinds/lockpick.ts';
	import type { MinigameProps } from '#lib/domain/minigame/minigame.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import { Button } from '#lib/ui/index.ts';

	let { params, seed, onfinish }: MinigameProps = $props();

	// The puzzle comes from the seed, so a reload shows the same lock.
	const pins = $derived(lockpickPins(params.difficulty, seed));
	// svelte-ignore state_referenced_locally
	let picksLeft = $state(Number(params.picks) || 1);
	let current = $state(0);
	let position = $state(0);
	let feedback = $state('');
	let over = false;

	// Under reduced motion the marker moves at half speed: the timing is the game, so it still moves.
	const slow = prefersReducedMotion() ? 2 : 1;
	let pinStart = performance.now();

	$effect(() => {
		let frame = requestAnimationFrame(function tick(now) {
			const pin = pins[current];
			if (pin) position = markerPosition(now - pinStart, pin.periodMs * slow);
			frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});

	function setPin() {
		const pin = pins[current];
		if (over || !pin) return;
		if (hitsPin(position, pin)) {
			feedback = m.minigame_lockpick_hit();
			current += 1;
			pinStart = performance.now();
			if (current === pins.length) {
				over = true;
				onfinish({ outcome: 'success', score: picksLeft });
			}
		} else {
			feedback = m.minigame_lockpick_miss();
			picksLeft -= 1;
			if (picksLeft === 0) {
				over = true;
				onfinish({ outcome: 'failure', score: 0 });
			}
		}
	}

	// Space or Enter anywhere sets the pin, so a keyboard player needs no focus after Start. A
	// focused button or field keeps its own keys.
	function onkeydown(event: KeyboardEvent) {
		// Holding the key down must not burn every pick at once.
		if (event.repeat || (event.key !== ' ' && event.key !== 'Enter')) return;
		if (
			event.target instanceof Element &&
			event.target.closest('button, a, input, select, textarea')
		)
			return;
		event.preventDefault();
		setPin();
	}
</script>

<svelte:window {onkeydown} />

<div class="lockpick">
	<ol class="pins" aria-label={m.minigame_lockpick_pins()}>
		{#each Array.from(pins.keys()) as index (index)}
			<li
				class={['pin', index < current && 'pin--set', index === current && 'pin--current']}
				aria-label={index < current
					? m.minigame_lockpick_pin_done({ number: index + 1 })
					: m.minigame_lockpick_pin_open({ number: index + 1 })}
			></li>
		{/each}
	</ol>

	{#if pins[current]}
		{@const pin = pins[current]}
		<p class="muted">
			{m.minigame_lockpick_track({ number: current + 1, total: pins.length })}
		</p>
		<div class="track" aria-hidden="true">
			<div
				class="zone"
				style:left="{(pin.center - pin.width / 2) * 100}%"
				style:width="{pin.width * 100}%"
			></div>
			<div class="marker" style:left="{position * 100}%"></div>
		</div>
	{/if}

	<p class="status">
		<span>{m.minigame_lockpick_picks_left({ count: picksLeft })}</span>
		<span role="status">{feedback}</span>
	</p>

	<Button block onclick={setPin}>{m.minigame_lockpick_set_pin()}</Button>
</div>

<style>
	.lockpick {
		display: grid;
		gap: var(--space-3);
	}

	.pins {
		display: flex;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pin {
		width: 1.25rem;
		height: 2.5rem;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
	}

	.pin--current {
		border-color: var(--color-accent);
	}

	.pin--set {
		border-color: var(--color-accent);
		background: var(--color-accent);
		box-shadow: 0 0 8px var(--color-accent);
	}

	.track {
		position: relative;
		height: 3rem;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		overflow: hidden;
	}

	.zone {
		position: absolute;
		top: 0;
		bottom: 0;
		background: var(--color-accent);
		opacity: 0.35;
		box-shadow: 0 0 12px var(--color-accent);
	}

	.marker {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 4px;
		margin-left: -2px;
		background: var(--color-text);
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--space-2);
		margin: 0;
		font-family: var(--font-display);
	}
</style>
