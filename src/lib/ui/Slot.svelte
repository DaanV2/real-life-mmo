<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SlotItem } from './types';

	interface Props {
		item?: SlotItem | null;
		selected?: boolean;
		/** Accessible label for an empty slot. */
		emptyLabel?: string;
		/** Spoken after the name when the item is equipped, e.g. "equipped". */
		equippedLabel?: string;
		onclick?: () => void;
		/** Custom content instead of the icon/initial. */
		children?: Snippet;
	}

	let {
		item,
		selected = false,
		emptyLabel = 'Empty slot',
		equippedLabel = 'equipped',
		onclick,
		children
	}: Props = $props();
</script>

<button
	type="button"
	class={['slot', !item && 'slot--empty', selected && 'slot--selected']}
	aria-label={item ? (item.equipped ? `${item.name} (${equippedLabel})` : item.name) : emptyLabel}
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
	{#if item?.equipped}
		<span class="slot__equipped" aria-hidden="true">E</span>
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
		padding: 0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		cursor: pointer;
	}

	.slot:disabled {
		cursor: default;
	}

	.slot--empty {
		border-style: dashed;
		background: transparent;
	}

	.slot--selected {
		border-color: var(--color-accent);
		box-shadow:
			0 0 0 2px var(--color-glow),
			0 0 16px -4px var(--color-glow);
	}

	.slot img {
		width: 75%;
		height: 75%;
		object-fit: contain;
	}

	.slot__initial {
		font-family: var(--font-display);
		font-size: var(--text-xl);
		font-weight: 600;
		color: var(--color-accent);
	}

	.slot__equipped {
		position: absolute;
		top: 0;
		left: 0;
		min-width: 1.2em;
		padding: 0 2px;
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 700;
		line-height: 1.3;
		text-align: center;
	}

	.slot__qty {
		position: absolute;
		right: 4px;
		bottom: 2px;
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 600;
	}
</style>
