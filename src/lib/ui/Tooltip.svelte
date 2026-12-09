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
		background: var(--color-bg-raised);
		color: var(--color-text);
		font-size: var(--text-sm);
		line-height: 1.35;
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border-strong),
			var(--px) 0 0 0 var(--color-border-strong),
			0 calc(var(--px) * -1) 0 0 var(--color-border-strong),
			0 var(--px) 0 0 var(--color-border-strong);
		transform: translateX(-50%);
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transition: opacity 120ms steps(3, end);
	}

	.tooltip--top .tooltip__bubble {
		bottom: calc(100% + 10px);
	}

	.tooltip--bottom .tooltip__bubble {
		top: calc(100% + 10px);
	}

	.tooltip:hover .tooltip__bubble,
	.tooltip:focus-within .tooltip__bubble {
		opacity: 1;
		visibility: visible;
	}
</style>
