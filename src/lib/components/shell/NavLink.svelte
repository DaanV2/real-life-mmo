<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/components/icons.ts';
	import type { NavItem } from '#lib/platform/nav.ts';

	interface Props {
		route: NavItem['route'] | '/logout';
		icon: IconName;
		iconSize?: number;
		label: string;
		active?: boolean;
		/** GM-only tool, shown in the admin colour. */
		admin?: boolean;
		/** A secondary action, such as logging out. */
		quiet?: boolean;
		/** Extra content after the label, such as the unread badge. */
		children?: Snippet;
	}

	let { route, icon, iconSize, label, active, admin, quiet, children }: Props = $props();
</script>

<a
	class={['link', active && 'link--active', admin && 'link--admin', quiet && 'link--quiet']}
	href={resolve(route)}
	aria-current={active ? 'page' : undefined}
>
	<Icon name={icon} size={iconSize} />
	<span>{label}</span>
	{@render children?.()}
</a>

<style>
	/* Shared link look (side nav and More sheet). */
	.link {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-control);
		color: var(--color-text-muted);
		text-decoration: none;
		font-weight: 700;
	}

	@media (hover: hover) {
		.link:hover {
			background: var(--color-surface-sunken);
			color: var(--color-text);
		}
	}

	.link--active {
		background: var(--color-surface-2);
		color: var(--color-text);
		box-shadow: inset 3px 0 0 var(--color-accent);
	}

	.link--active :global(svg) {
		color: var(--color-accent);
		filter: drop-shadow(0 0 6px var(--color-glow));
	}

	/* GM-only tools wear the admin colour, so they read as a different kind of action. */
	.link--admin :global(svg) {
		color: var(--color-admin);
	}

	.link--admin.link--active {
		background: var(--color-admin-dark);
		box-shadow: inset 3px 0 0 var(--color-admin);
	}

	.link--admin.link--active :global(svg) {
		filter: drop-shadow(0 0 6px var(--color-admin-dark));
	}

	.link--quiet {
		font-weight: 400;
		font-size: var(--text-sm);
	}
</style>
