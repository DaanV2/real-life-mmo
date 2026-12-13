<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `solid`: accent fill (status, counts). `outline`: small tag. `neutral`: quiet state label. */
		variant?: 'solid' | 'outline' | 'neutral';
		class?: string;
		children: Snippet;
	}

	let { variant = 'solid', class: cls, children }: Props = $props();
</script>

<span class={['badge', `badge--${variant}`, cls]}>{@render children()}</span>

<style>
	.badge {
		display: inline-block;
		min-width: 1.5rem;
		padding: 2px var(--space-3);
		border: 1px solid transparent;
		border-radius: var(--radius-pill);
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: center;
	}

	.badge--solid {
		background: var(--color-accent);
		box-shadow: 0 0 12px -2px var(--color-glow);
		color: var(--color-text-inverse);
	}

	.badge--outline {
		padding: 0 var(--space-2);
		border-color: var(--color-border-strong);
		color: var(--color-accent);
	}

	.badge--neutral {
		border-color: var(--color-border);
		background: var(--color-surface-sunken);
	}
</style>
