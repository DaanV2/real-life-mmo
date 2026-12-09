<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SlotItem } from './types';

	interface Props {
		item?: SlotItem | null;
		selected?: boolean;
		/** Accessible label for an empty slot. */
		emptyLabel?: string;
		onclick?: () => void;
		/** Custom content instead of the icon/initial. */
		children?: Snippet;
	}

	let { item, selected = false, emptyLabel = 'Empty slot', onclick, children }: Props = $props();
</script>

<button
	type="button"
	class={['slot', !item && 'slot--empty', selected && 'slot--selected']}
	aria-label={item ? item.name : emptyLabel}
	aria-pressed={onclick ? selected : undefined}
	disabled={!onclick}
	{onclick}
>
	{#if children}
		{@render children()}
	{:else if item?.icon}
		<img src={item.icon} alt="" />
	{:else if item}
		<span class="slot__initial" aria-hidden="true">{item.name.slice(0, 1)}</span>
	{/if}
	{#if item?.quantity && item.quantity > 1}
		<span class="slot__qty">{item.quantity}</span>
	{/if}
</button>

<style>
	.slot {
		position: relative;
		display: grid;
		place-items: center;
		width: var(--slot-size, 56px);
		aspect-ratio: 1;
		margin: var(--px);
		padding: 0;
		border: 0;
		background: var(--color-surface-sunken);
		color: var(--color-text);
		cursor: pointer;
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border),
			var(--px) 0 0 0 var(--color-border),
			0 calc(var(--px) * -1) 0 0 var(--color-border),
			0 var(--px) 0 0 var(--color-border),
			inset var(--px) var(--px) 0 0 var(--color-border-dark);
	}

	.slot:disabled {
		cursor: default;
	}

	.slot--empty {
		background:
			linear-gradient(45deg, transparent 46%, rgb(255 255 255 / 0.04) 46% 54%, transparent 54%),
			var(--color-surface-sunken);
	}

	.slot--selected {
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-accent),
			var(--px) 0 0 0 var(--color-accent),
			0 calc(var(--px) * -1) 0 0 var(--color-accent),
			0 var(--px) 0 0 var(--color-accent),
			inset 0 0 0 var(--px) var(--color-accent-dark);
	}

	.slot img {
		width: 75%;
		height: 75%;
		object-fit: contain;
	}

	.slot__initial {
		font-family: var(--font-pixel);
		font-size: var(--text-xl);
		color: var(--color-accent);
	}

	.slot__qty {
		position: absolute;
		right: 3px;
		bottom: 1px;
		font-family: var(--font-pixel);
		font-size: var(--text-xs);
		text-shadow:
			1px 1px 0 var(--color-border-dark),
			-1px -1px 0 var(--color-border-dark);
	}
</style>
