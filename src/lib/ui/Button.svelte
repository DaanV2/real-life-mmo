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
		--btn-border: transparent;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-5);
		border: 1px solid var(--btn-border);
		border-radius: var(--radius-control);
		background: var(--btn-bg);
		color: var(--btn-fg);
		font-family: var(--font-display);
		font-size: var(--text-md);
		font-weight: 600;
		letter-spacing: 0.02em;
		cursor: pointer;
		user-select: none;
		transition:
			box-shadow 0.15s,
			transform 0.1s,
			background 0.15s;
	}

	.btn--primary {
		box-shadow: 0 0 18px -4px var(--color-glow);
	}

	@media (hover: hover) {
		.btn:hover:not(:disabled) {
			box-shadow: 0 0 22px -2px var(--color-glow);
		}
	}

	.btn:active:not(:disabled) {
		transform: translateY(1px);
	}

	.btn:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}

	.btn--secondary {
		--btn-bg: var(--color-surface-2);
		--btn-fg: var(--color-text);
		--btn-border: var(--color-border-strong);
	}

	.btn--danger {
		--btn-bg: var(--color-danger);
		--btn-fg: #fff;
	}

	.btn--ghost {
		--btn-bg: transparent;
		--btn-fg: var(--color-accent);
	}

	@media (hover: hover) {
		.btn--ghost:hover:not(:disabled) {
			background: var(--color-surface-sunken);
			box-shadow: none;
		}
	}

	.btn--block {
		width: 100%;
	}
</style>
