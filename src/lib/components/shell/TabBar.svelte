<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { activeHref, type NavItem } from '#lib/platform/nav.ts';
	import type { Theme } from '#lib/platform/theme.ts';
	import NavControls from './NavControls.svelte';
	import NavLink from './NavLink.svelte';
	import UnreadBadge from './UnreadBadge.svelte';

	interface Props {
		/** Tabs that stay on the bar. */
		primary: NavItem[];
		/** Everything else, listed in the More sheet. */
		more: NavItem[];
		/** Undefined when nobody is signed in. */
		userName: string | undefined;
		roleLabel: string;
		unreadChat: number;
		theme: Theme;
	}

	let { primary, more, userName, roleLabel, unreadChat, theme }: Props = $props();

	const current = $derived(activeHref(page.url.pathname, [...primary, ...more]));
	const moreActive = $derived(more.some((item) => item.href === current));

	let moreOpen = $state(false);
	afterNavigate(() => (moreOpen = false));
</script>

<svelte:window onkeydown={(e: KeyboardEvent) => e.key === 'Escape' && (moreOpen = false)} />

<!-- Phone: a bottom bar (side rail when the screen is short, e.g. landscape) and a "More" sheet. -->
<nav class="tabs" aria-label={m.nav_label_phone()}>
	{#if moreOpen}
		<div class="sheet" id="more-sheet">
			{#if userName !== undefined}
				<p class="sheet__user">
					<strong>{userName}</strong>
					<span>{roleLabel}</span>
				</p>
			{/if}
			<ul>
				{#each more as item (item.href)}
					<li>
						<NavLink
							route={item.route}
							icon={item.icon}
							label={item.label()}
							active={item.href === current}
							admin={item.admin}
						/>
					</li>
				{/each}
			</ul>
			<div class="sheet__footer">
				<NavControls {theme} />
			</div>
		</div>
	{/if}
	<ul class="tabs__bar">
		{#each primary as item (item.href)}
			{@const active = item.href === current}
			<li>
				<a
					class={['tab', active && 'tab--active', item.admin && 'tab--admin']}
					href={resolve(item.route)}
					aria-current={active ? 'page' : undefined}
				>
					<Icon name={item.icon} />
					<span>{item.label()}</span>
					{#if item.href === '/chat'}
						<UnreadBadge count={unreadChat} />
					{/if}
				</a>
			</li>
		{/each}
		<li>
			<button
				type="button"
				class={['tab', (moreOpen || moreActive) && 'tab--active']}
				aria-expanded={moreOpen}
				aria-controls="more-sheet"
				onclick={() => (moreOpen = !moreOpen)}
			>
				<Icon name="more" />
				<span>{m.nav_more()}</span>
			</button>
		</li>
	</ul>
</nav>

<style>
	.tab {
		position: relative;
	}

	.tab :global(.unread) {
		position: absolute;
		top: var(--space-1);
		left: calc(50% + 6px);
	}

	/* Bottom bar */
	.tabs {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 20;
		padding-bottom: env(safe-area-inset-bottom);
		border-top: 1px solid var(--color-border);
		/* Nearly opaque: page text scrolling underneath must not show through the labels. */
		background: color-mix(in srgb, var(--color-surface-solid) 92%, transparent);
		backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		-webkit-backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
	}

	.tabs ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tabs__bar {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
	}

	.tab {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		width: 100%;
		height: var(--nav-height);
		padding: var(--space-1) 2px;
		border: 0;
		background: transparent;
		color: var(--color-text-muted);
		font: inherit;
		font-family: var(--font-body);
		font-size: 0.6875rem;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.tab span {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tab--active {
		color: var(--color-accent);
	}

	.tab--active :global(svg) {
		filter: drop-shadow(0 0 6px var(--color-glow));
	}

	.tab--admin :global(svg) {
		color: var(--color-admin);
	}

	.tab--admin.tab--active {
		color: var(--color-admin);
	}

	.sheet {
		position: absolute;
		inset: auto var(--space-3) calc(100% + var(--space-2)) var(--space-3);
		display: grid;
		gap: var(--space-2);
		max-height: calc(100dvh - var(--nav-height) - var(--space-5));
		overflow-y: auto;
		padding: var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-panel);
		background: var(--color-surface-solid);
		box-shadow: var(--shadow-panel);
	}

	.sheet ul {
		display: grid;
		gap: var(--space-1);
	}

	.sheet__user {
		display: grid;
		margin: 0;
		padding: 0 var(--space-3);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.sheet__footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		border-top: 1px solid var(--color-border);
		padding-top: var(--space-2);
	}

	/* Side rail: short screens, such as a phone held sideways. The bar moves to the left edge. */
	@media (orientation: landscape) and (max-height: 520px) {
		.tabs {
			display: block;
			inset: 0 auto 0 0;
			width: calc(var(--rail-width) + env(safe-area-inset-left));
			padding: 0 0 0 env(safe-area-inset-left);
			overflow-y: auto;
			border-top: 0;
			border-right: 1px solid var(--color-border);
		}

		.tabs__bar {
			grid-auto-flow: row;
			grid-auto-rows: minmax(var(--tap-target), 1fr);
			min-height: 100%;
		}

		.tab {
			height: auto;
			min-height: 52px;
		}

		.sheet {
			inset: auto auto var(--space-2) calc(100% + var(--space-2));
			width: min(22rem, calc(100vw - var(--rail-width) - var(--space-5)));
			max-height: calc(100dvh - var(--space-4));
		}
	}

	/* The side nav takes over (see the app layout). */
	@media (min-width: 768px) and (min-height: 521px) {
		.tabs {
			display: none;
		}
	}
</style>
