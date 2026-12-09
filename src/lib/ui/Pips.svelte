<script lang="ts">
	import { clampPips, type ResourceColor } from './bar';

	interface Props {
		label: string;
		value: number;
		max: number;
		color?: ResourceColor;
		/** When provided, pips become buttons; called with the new value. */
		onchange?: (value: number) => void;
	}

	let { label, value, max, color = 'hope', onchange }: Props = $props();

	const filled = $derived(clampPips(value, max));
	const total = $derived(Math.max(0, Math.floor(max)));
</script>

<div
	class="pips"
	style:--pip-color={`var(--color-${color})`}
	style:--pip-dark={`var(--color-${color}-dark)`}
>
	<span class="pips__label">{label} <span class="pips__count">{filled}/{total}</span></span>
	{#if onchange}
		<div class="pips__row" role="group" aria-label={label}>
			{#each { length: total }, i (i)}
				<button
					type="button"
					class={['pip', i < filled && 'pip--on']}
					aria-label={`${label} ${i + 1}`}
					aria-pressed={i < filled}
					onclick={() => onchange(i + 1 === filled ? i : i + 1)}
				></button>
			{/each}
		</div>
	{:else}
		<div
			class="pips__row"
			role="meter"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={total}
			aria-valuenow={filled}
		>
			{#each { length: total }, i (i)}
				<span class={['pip', i < filled && 'pip--on']}></span>
			{/each}
		</div>
	{/if}
</div>

<style>
	.pips {
		display: grid;
		gap: var(--space-1);
	}

	.pips__label {
		font-family: var(--font-pixel);
		font-size: var(--text-sm);
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.pips__count {
		color: var(--color-text);
	}

	.pips__row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.pip {
		position: relative;
		width: 18px;
		height: 18px;
		margin: var(--px);
		padding: 0;
		border: 0;
		background: var(--color-surface-sunken);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border-dark),
			var(--px) 0 0 0 var(--color-border-dark),
			0 calc(var(--px) * -1) 0 0 var(--color-border-dark),
			0 var(--px) 0 0 var(--color-border-dark);
	}

	button.pip {
		cursor: pointer;
	}

	/* Larger tap target without changing the visual size. */
	button.pip::after {
		content: '';
		position: absolute;
		inset: -10px;
	}

	.pip--on {
		background: var(--pip-color);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border-dark),
			var(--px) 0 0 0 var(--color-border-dark),
			0 calc(var(--px) * -1) 0 0 var(--color-border-dark),
			0 var(--px) 0 0 var(--color-border-dark),
			inset -3px -3px 0 0 var(--pip-dark),
			inset 3px 3px 0 0 color-mix(in srgb, var(--pip-color) 60%, white);
	}
</style>
