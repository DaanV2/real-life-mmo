<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLElement> {
		title?: string;
		variant?: 'default' | 'inset' | 'accent';
		children: Snippet;
		actions?: Snippet;
	}

	let { title, variant = 'default', children, actions, class: cls, ...rest }: Props = $props();

	// A titled panel is a named landmark region (getByRole('region', { name: title })).
	const titleId = $props.id();
</script>

<section
	class={['panel', `panel--${variant}`, cls]}
	aria-labelledby={title ? titleId : undefined}
	{...rest}
>
	{#if title || actions}
		<header class="panel__header">
			{#if title}<h2 class="panel__title" id={titleId}>{title}</h2>{/if}
			{#if actions}<div class="panel__actions">{@render actions()}</div>{/if}
		</header>
	{/if}
	<div class="panel__body">
		{@render children()}
	</div>
</section>

<style>
	/* A floating glass window: blurred backdrop, hairline edge, light catching the top rim. */
	.panel {
		position: relative;
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-panel);
		background: var(--color-surface);
		backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		-webkit-backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		box-shadow: var(--shadow-panel);
	}

	.panel::before {
		content: '';
		position: absolute;
		top: -1px;
		left: 12%;
		right: 12%;
		height: 1px;
		background: linear-gradient(90deg, transparent, var(--color-edge-light), transparent);
		pointer-events: none;
	}

	.panel--inset {
		background: var(--color-surface-sunken);
		box-shadow: none;
	}

	.panel--inset::before {
		display: none;
	}

	.panel--accent {
		border-color: var(--color-border-strong);
		box-shadow:
			var(--shadow-panel),
			0 0 0 1px var(--color-glow),
			0 0 32px -8px var(--color-glow);
	}

	.panel__header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin-bottom: var(--space-4);
	}

	.panel__title {
		margin: 0;
		font-size: var(--text-lg);
		color: var(--color-text);
	}
</style>
