<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Icon from '#lib/components/Icon.svelte';
	import { stepValue } from './number-input';

	interface Props extends Omit<HTMLInputAttributes, 'value' | 'type' | 'min' | 'max' | 'step'> {
		value: number;
		min?: number;
		max?: number;
		step?: number;
		/** Accessible names for the buttons, e.g. "Decrease Agility". */
		decreaseLabel: string;
		increaseLabel: string;
	}

	let {
		value = $bindable(),
		min,
		max,
		step = 1,
		decreaseLabel,
		increaseLabel,
		class: cls,
		...rest
	}: Props = $props();

	// Press and hold repeats, so big pools (HP 0–120) don't need dozens of taps.
	let timer: ReturnType<typeof setTimeout> | undefined;

	function nudge(direction: 1 | -1) {
		value = stepValue(value, direction * step, min, max);
	}

	function start(direction: 1 | -1, event: PointerEvent) {
		event.preventDefault();
		nudge(direction);
		let delay = 400;
		const repeat = () => {
			nudge(direction);
			delay = Math.max(60, delay * 0.8);
			timer = setTimeout(repeat, delay);
		};
		timer = setTimeout(repeat, delay);
	}

	function stop() {
		clearTimeout(timer);
		timer = undefined;
	}
</script>

<span class={['stepper', cls]}>
	<button
		type="button"
		class="stepper__btn"
		aria-label={decreaseLabel}
		disabled={min !== undefined && value <= min}
		onpointerdown={(e) => start(-1, e)}
		onpointerup={stop}
		onpointerleave={stop}
		onpointercancel={stop}
		onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), nudge(-1))}
	>
		<Icon name="minus" size={18} />
	</button>
	<input type="number" inputmode="numeric" {min} {max} {step} bind:value {...rest} />
	<button
		type="button"
		class="stepper__btn"
		aria-label={increaseLabel}
		disabled={max !== undefined && value >= max}
		onpointerdown={(e) => start(1, e)}
		onpointerup={stop}
		onpointerleave={stop}
		onpointercancel={stop}
		onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), nudge(1))}
	>
		<Icon name="plus" size={18} />
	</button>
</span>

<style>
	.stepper {
		display: inline-flex;
		align-items: stretch;
		min-width: 0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		overflow: hidden;
	}

	.stepper:focus-within {
		border-color: var(--color-accent);
		box-shadow: 0 0 0 3px var(--color-glow);
	}

	/* The stepper draws the border; its scoped selector outranks the shared `.form input` rule. */
	.stepper input {
		flex: 1 1 3ch;
		width: 4ch;
		min-width: 0;
		min-height: var(--tap-target);
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
		color: var(--color-text);
		font-family: var(--font-display);
		font-size: var(--text-lg);
		font-weight: 600;
		text-align: center;
		font-variant-numeric: tabular-nums;
		appearance: textfield;
		-moz-appearance: textfield;
	}

	.stepper input::-webkit-inner-spin-button,
	.stepper input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}

	.stepper__btn {
		display: grid;
		place-items: center;
		flex: none;
		width: var(--tap-target);
		border: 0;
		background: transparent;
		color: var(--color-accent);
		cursor: pointer;
		touch-action: manipulation;
		user-select: none;
		-webkit-user-select: none;
	}

	/* Touch screens keep :hover after a tap, so only devices that really hover get it. */
	@media (hover: hover) {
		.stepper__btn:hover:not(:disabled) {
			background: var(--color-surface-2);
		}
	}

	.stepper__btn:active:not(:disabled) {
		background: var(--color-glow);
	}

	.stepper__btn:disabled {
		color: var(--color-text-dim);
		cursor: default;
	}
</style>
