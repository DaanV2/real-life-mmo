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
		font-size: var(--text-sm);
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.pips__count {
		margin-left: var(--space-1);
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-text);
	}

	.pips__row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	/* Diamonds read as "slots" rather than generic dots. */
	.pip {
		position: relative;
		width: 16px;
		height: 16px;
		margin: 3px;
		padding: 0;
		border: 1.5px solid color-mix(in srgb, var(--pip-color) 55%, transparent);
		border-radius: 3px;
		background: transparent;
		transform: rotate(45deg);
		transition:
			background 0.15s,
			box-shadow 0.15s;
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
		border-color: var(--pip-color);
		background: var(--pip-color);
		box-shadow: 0 0 10px color-mix(in srgb, var(--pip-color) 65%, transparent);
	}
</style>
