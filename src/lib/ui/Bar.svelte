<script lang="ts">
	import { flashFor, type Flash } from '#lib/platform/display.ts';
	import { play } from '#lib/platform/sound.svelte.ts';
	import { barPercent, type ResourceColor } from './bar';

	interface Props {
		label: string;
		value: number;
		max: number;
		color?: ResourceColor;
		/** Show "value/max" next to the label. */
		showValue?: boolean;
		/** Number of segments drawn across the bar (0 = none). */
		segments?: number;
		/** Also play the damage/heal sound when the value changes (animation always plays). */
		cue?: boolean;
	}

	let {
		label,
		value,
		max,
		color = 'hp',
		showValue = true,
		segments = 10,
		cue = false
	}: Props = $props();

	const percent = $derived(barPercent(value, max));

	// Pulse the bar when its value moves (not on first render).
	let flash = $state<Flash | null>(null);
	let previous: number | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		const next = value;
		const result = flashFor(previous, next);
		previous = next;
		if (!result) return;
		flash = result;
		if (cue) play(result);
		clearTimeout(timer);
		timer = setTimeout(() => (flash = null), 600);
	});
	$effect(() => () => clearTimeout(timer));
</script>

<div
	class={['bar', flash && `bar--${flash}`]}
	style:--bar-color={`var(--color-${color})`}
	style:--bar-dark={`var(--color-${color}-dark)`}
>
	<div class="bar__meta">
		<span class="bar__label">{label}</span>
		{#if showValue}<span class="bar__value">{value}/{max}</span>{/if}
	</div>
	<div
		class="bar__track"
		role="meter"
		aria-label={label}
		aria-valuemin={0}
		aria-valuemax={max}
		aria-valuenow={value}
		style:--segments={segments}
	>
		<div class="bar__fill" style:width={`${percent}%`}></div>
		{#if segments > 0}<div class="bar__ticks" aria-hidden="true"></div>{/if}
	</div>
</div>

<style>
	.bar {
		display: grid;
		gap: var(--space-1);
	}

	/* Damage shakes the bar in steps; healing glows. Reduced motion zeroes both (tokens.css). */
	.bar--damage .bar__track {
		animation: bar-shake 0.4s steps(6);
	}

	.bar--heal .bar__fill {
		animation: bar-glow 0.6s steps(6);
	}

	@keyframes bar-shake {
		20% {
			transform: translateX(-3px);
		}
		40% {
			transform: translateX(3px);
		}
		60% {
			transform: translateX(-2px);
		}
		80% {
			transform: translateX(2px);
		}
	}

	@keyframes bar-glow {
		50% {
			filter: brightness(1.8);
		}
	}

	.bar__meta {
		display: flex;
		justify-content: space-between;
		font-size: var(--text-sm);
	}

	.bar__label {
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.bar__value {
		font-family: var(--font-display);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.bar__track {
		position: relative;
		height: 12px;
		border-radius: var(--radius-pill);
		background: var(--bar-dark);
		overflow: hidden;
	}

	.bar__fill {
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--bar-color) 70%, transparent),
			var(--bar-color)
		);
		box-shadow: 0 0 12px color-mix(in srgb, var(--bar-color) 60%, transparent);
		transition: width 300ms ease-out;
	}

	.bar__ticks {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(
			90deg,
			transparent 0 calc(100% / var(--segments) - 1px),
			rgb(0 0 0 / 0.25) calc(100% / var(--segments) - 1px) calc(100% / var(--segments))
		);
		pointer-events: none;
	}
</style>
