<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Tooltip text. */
		text: string;
		placement?: 'top' | 'bottom';
		children: Snippet;
	}

	let { text, placement = 'top', children }: Props = $props();

	const id = $props.id();
</script>

<!-- Shows on hover and when the trigger has keyboard/tap focus. -->
<span class={['tooltip', `tooltip--${placement}`]} aria-describedby={id}>
	{@render children()}
	<span class="tooltip__bubble" role="tooltip" {id}>{text}</span>
</span>

<style>
	.tooltip {
		position: relative;
		display: inline-flex;
	}

	.tooltip__bubble {
		position: absolute;
		left: 50%;
		z-index: 50;
		width: max-content;
		max-width: min(260px, 80vw);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-solid);
		color: var(--color-text);
		font-size: var(--text-sm);
		line-height: 1.35;
		box-shadow: var(--shadow-panel);
		transform: translateX(-50%);
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transition: opacity 120ms ease-out;
	}

	.tooltip--top .tooltip__bubble {
		bottom: calc(100% + 8px);
	}

	.tooltip--bottom .tooltip__bubble {
		top: calc(100% + 8px);
	}

	.tooltip:hover .tooltip__bubble,
	.tooltip:focus-within .tooltip__bubble {
		opacity: 1;
		visibility: visible;
	}
</style>
