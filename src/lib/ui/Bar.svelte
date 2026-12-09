<script lang="ts">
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
	}

	let { label, value, max, color = 'hp', showValue = true, segments = 10 }: Props = $props();

	const percent = $derived(barPercent(value, max));
</script>

<div
	class="bar"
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
		font-family: var(--font-pixel);
	}

	.bar__meta {
		display: flex;
		justify-content: space-between;
		font-size: var(--text-sm);
		letter-spacing: 0.04em;
	}

	.bar__label {
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	.bar__value {
		font-variant-numeric: tabular-nums;
	}

	.bar__track {
		position: relative;
		height: 18px;
		margin: var(--px);
		background: var(--color-surface-sunken);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border-dark),
			var(--px) 0 0 0 var(--color-border-dark),
			0 calc(var(--px) * -1) 0 0 var(--color-border-dark),
			0 var(--px) 0 0 var(--color-border-dark);
		overflow: hidden;
	}

	.bar__fill {
		height: 100%;
		background: linear-gradient(
			180deg,
			color-mix(in srgb, var(--bar-color) 65%, white) 0 3px,
			var(--bar-color) 3px calc(100% - 4px),
			var(--bar-dark) calc(100% - 4px)
		);
		transition: width 300ms steps(8, end);
	}

	.bar__ticks {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(
			90deg,
			transparent 0 calc(100% / var(--segments) - 2px),
			rgb(0 0 0 / 0.45) calc(100% / var(--segments) - 2px) calc(100% / var(--segments))
		);
		pointer-events: none;
	}
</style>
