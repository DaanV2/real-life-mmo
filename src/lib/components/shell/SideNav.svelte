<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { activeHref, type NavItem } from '#lib/platform/nav.ts';
	import type { Theme } from '#lib/platform/theme.ts';
	import NavControls from './NavControls.svelte';
	import NavLink from './NavLink.svelte';
	import UnreadBadge from './UnreadBadge.svelte';

	interface Props {
		items: NavItem[];
		/** Undefined when nobody is signed in. */
		userName: string | undefined;
		roleLabel: string;
		unreadChat: number;
		theme: Theme;
	}

	let { items, userName, roleLabel, unreadChat, theme }: Props = $props();

	const current = $derived(activeHref(page.url.pathname, items));
	const mainItems = $derived(items.filter((item) => !item.admin));
	const adminItems = $derived(items.filter((item) => item.admin));
</script>

{#snippet sideLink(item: NavItem)}
	<li>
		<NavLink
			route={item.route}
			icon={item.icon}
			label={item.label()}
			active={item.href === current}
			admin={item.admin}
		>
			{#if item.href === '/chat'}
				<UnreadBadge count={unreadChat} />
			{/if}
		</NavLink>
	</li>
{/snippet}

<!-- Tablet / laptop: side nav with everything. -->
<nav class="side" aria-label={m.nav_label()}>
	<div class="side__brand">
		<span class="side__title">{m.app_name()}</span>
		{#if userName !== undefined}
			<span class="side__user">{userName}</span>
			<span class="side__role">{roleLabel}</span>
		{/if}
	</div>
	<div class="side__list">
		<ul>
			{#each mainItems as item (item.href)}
				{@render sideLink(item)}
			{/each}
		</ul>
		{#if adminItems.length > 0}
			<h2 class="side__group">{m.nav_group_admin()}</h2>
			<ul>
				{#each adminItems as item (item.href)}
					{@render sideLink(item)}
				{/each}
			</ul>
		{/if}
	</div>
	<div class="side__footer">
		<NavControls {theme} />
	</div>
</nav>

<style>
	.side {
		display: none;
	}

	/* Side rail screens (see the app layout): the tab bar replaces the side nav. */
	@media (orientation: landscape) and (max-height: 520px) {
		.side {
			display: none;
		}
	}

	/* Tablet / laptop: persistent glass side nav (needs room: tall enough for its items). */
	@media (min-width: 768px) and (min-height: 521px) {
		.side {
			position: sticky;
			top: 0;
			display: flex;
			flex-direction: column;
			gap: var(--space-3);
			height: 100dvh;
			padding: var(--space-4) var(--space-3);
			border-right: 1px solid var(--color-border);
			background: var(--color-surface);
			backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
			-webkit-backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		}

		.side__brand {
			display: grid;
			padding: 0 var(--space-3);
		}

		.side__title {
			margin-bottom: var(--space-2);
			font-family: var(--font-display);
			font-size: var(--text-lg);
			font-weight: 600;
			color: var(--color-accent);
			text-shadow: 0 0 18px var(--color-glow);
		}

		.side__user {
			font-weight: 700;
		}

		.side__role {
			font-size: var(--text-sm);
			color: var(--color-text-muted);
		}

		.side__list {
			display: grid;
			align-content: start;
			gap: var(--space-1);
			flex: 1;
			min-height: 0;
			overflow-y: auto;
		}

		.side__list ul {
			display: grid;
			gap: var(--space-1);
			margin: 0;
			padding: 0;
			list-style: none;
		}

		/* The labelled divider before the GM-only tools. */
		.side__group {
			margin: var(--space-3) 0 var(--space-1);
			padding: var(--space-2) var(--space-3) 0;
			border-top: 1px solid var(--color-admin-dark);
			font-family: var(--font-display);
			font-size: var(--text-xs);
			font-weight: 600;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: var(--color-admin);
		}

		.side__footer {
			display: grid;
			gap: var(--space-1);
			padding-top: var(--space-2);
			border-top: 1px solid var(--color-border);
		}
	}
</style>
