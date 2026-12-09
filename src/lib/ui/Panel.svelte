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
	/* Pixel border: four offset shadows leave the corners notched; inset shadows add a bevel. */
	.panel {
		--panel-bg: var(--color-surface);
		--panel-border: var(--color-border);
		--panel-light: var(--color-highlight);
		--panel-dark: var(--color-surface-sunken);
		position: relative;
		margin: var(--px);
		padding: var(--space-4);
		background: var(--panel-bg);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--panel-border),
			var(--px) 0 0 0 var(--panel-border),
			0 calc(var(--px) * -1) 0 0 var(--panel-border),
			0 var(--px) 0 0 var(--panel-border),
			inset var(--px) var(--px) 0 0 var(--panel-light),
			inset calc(var(--px) * -1) calc(var(--px) * -1) 0 0 var(--panel-dark),
			0 calc(var(--px) * 3) 0 0 rgb(0 0 0 / 0.35);
	}

	.panel--inset {
		--panel-bg: var(--color-surface-sunken);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--panel-border),
			var(--px) 0 0 0 var(--panel-border),
			0 calc(var(--px) * -1) 0 0 var(--panel-border),
			0 var(--px) 0 0 var(--panel-border),
			inset var(--px) var(--px) 0 0 var(--color-border-dark);
	}

	.panel--accent {
		--panel-border: var(--color-accent-dark);
		--panel-light: var(--color-surface-2);
	}

	.panel__header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin: calc(var(--space-4) * -1) calc(var(--space-4) * -1) var(--space-4);
		padding: var(--space-2) var(--space-4);
		background: var(--color-surface-2);
		border-bottom: var(--px) solid var(--color-border-dark);
	}

	.panel__title {
		margin: 0;
		font-size: var(--text-lg);
		color: var(--color-accent);
	}
</style>
