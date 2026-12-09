<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
		block?: boolean;
		children: Snippet;
	}

	let {
		variant = 'primary',
		block = false,
		type = 'button',
		children,
		class: cls,
		...rest
	}: Props = $props();
</script>

<button {type} class={['btn', `btn--${variant}`, block && 'btn--block', cls]} {...rest}>
	{@render children()}
</button>

<style>
	.btn {
		--btn-bg: var(--color-accent);
		--btn-fg: var(--color-text-inverse);
		--btn-light: var(--color-accent-strong);
		--btn-dark: var(--color-accent-dark);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		margin: var(--px);
		padding: var(--space-2) var(--space-4);
		border: 0;
		background: var(--btn-bg);
		color: var(--btn-fg);
		font-family: var(--font-pixel);
		font-size: var(--text-md);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		cursor: pointer;
		user-select: none;
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border-dark),
			var(--px) 0 0 0 var(--color-border-dark),
			0 calc(var(--px) * -1) 0 0 var(--color-border-dark),
			0 var(--px) 0 0 var(--color-border-dark),
			inset var(--px) var(--px) 0 0 var(--btn-light),
			inset calc(var(--px) * -1) calc(var(--px) * -1) 0 0 var(--btn-dark);
	}

	.btn:hover:not(:disabled) {
		filter: brightness(1.08);
	}

	.btn:active:not(:disabled) {
		transform: translateY(2px);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border-dark),
			var(--px) 0 0 0 var(--color-border-dark),
			0 calc(var(--px) * -1) 0 0 var(--color-border-dark),
			0 var(--px) 0 0 var(--color-border-dark),
			inset var(--px) var(--px) 0 0 var(--btn-dark);
	}

	.btn:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}

	.btn--secondary {
		--btn-bg: var(--color-surface-2);
		--btn-fg: var(--color-text);
		--btn-light: var(--color-border);
		--btn-dark: var(--color-surface-sunken);
	}

	.btn--danger {
		--btn-bg: var(--color-hp);
		--btn-fg: var(--color-text);
		--btn-light: color-mix(in srgb, var(--color-hp) 60%, white);
		--btn-dark: var(--color-hp-dark);
	}

	.btn--ghost {
		--btn-bg: transparent;
		--btn-fg: var(--color-text-muted);
		box-shadow: none;
	}

	.btn--block {
		display: flex;
		width: calc(100% - var(--px) * 2);
	}
</style>
