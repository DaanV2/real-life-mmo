<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TabItem } from './types';

	interface Props {
		tabs: TabItem[];
		/** Active tab id (bindable). */
		value?: string;
		/** Accessible name for the tab list. */
		label: string;
		/** Rendered with the active tab id. */
		children: Snippet<[string]>;
	}

	let { tabs, value = $bindable(), label, children }: Props = $props();

	const baseId = $props.id();
	const active = $derived(value ?? tabs[0]?.id ?? '');
	const buttons: HTMLButtonElement[] = [];

	function onkeydown(event: KeyboardEvent, index: number) {
		let next: number;
		if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
		else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = tabs.length - 1;
		else return;
		event.preventDefault();
		value = tabs[next].id;
		buttons[next]?.focus();
	}
</script>

<div class="tabs">
	<div class="tabs__list" role="tablist" aria-label={label}>
		{#each tabs as tab, i (tab.id)}
			<button
				bind:this={buttons[i]}
				type="button"
				role="tab"
				id={`${baseId}-tab-${tab.id}`}
				aria-controls={`${baseId}-panel`}
				aria-selected={active === tab.id}
				tabindex={active === tab.id ? 0 : -1}
				class={['tabs__tab', active === tab.id && 'tabs__tab--active']}
				onclick={() => (value = tab.id)}
				onkeydown={(e) => onkeydown(e, i)}
			>
				{tab.label}
			</button>
		{/each}
	</div>
	<div
		class="tabs__panel"
		role="tabpanel"
		id={`${baseId}-panel`}
		aria-labelledby={`${baseId}-tab-${active}`}
	>
		{@render children(active)}
	</div>
</div>

<style>
	.tabs__list {
		display: flex;
		gap: var(--space-1);
		overflow-x: auto;
		padding: var(--space-1);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		scrollbar-width: none;
	}

	.tabs__tab {
		flex: 1 0 auto;
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-4);
		border: 0;
		border-radius: calc(var(--radius-control) - 3px);
		background: transparent;
		color: var(--color-text-muted);
		font-family: var(--font-display);
		font-size: var(--text-md);
		font-weight: 600;
		cursor: pointer;
	}

	.tabs__tab--active {
		background: var(--color-surface-2);
		color: var(--color-text);
		box-shadow: inset 0 -2px 0 var(--color-accent);
	}

	.tabs__panel {
		padding: var(--space-4) 0 0;
	}
</style>
