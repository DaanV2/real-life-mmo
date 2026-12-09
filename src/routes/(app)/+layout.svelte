<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import { isActive, navItemsFor } from '#lib/nav.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const items = $derived(data.user ? navItemsFor(data.user.role) : []);
	const roleLabel = $derived(
		data.user?.role === 'gm'
			? m.role_gm()
			: data.user?.role === 'display'
				? m.role_display()
				: m.role_player()
	);
</script>

<div class="shell">
	<nav class="nav" aria-label={m.nav_label()}>
		<div class="nav__brand">
			<span class="nav__title">{m.app_name()}</span>
			{#if data.user}
				<span class="nav__user">
					{m.signed_in_as({ username: data.user.username })}<br />
					<span class="nav__role">{roleLabel}</span>
				</span>
			{/if}
		</div>
		<ul class="nav__list">
			{#each items as item (item.href)}
				{@const active = isActive(page.url.pathname, item.href)}
				<li>
					<a
						class={['nav__link', active && 'nav__link--active']}
						href={resolve(item.route)}
						aria-current={active ? 'page' : undefined}
					>
						<PixelIcon name={item.icon} />
						<span class="nav__label">{item.label()}</span>
					</a>
				</li>
			{/each}
		</ul>
		<a class="nav__logout" href={resolve('/logout')}>{m.nav_logout()}</a>
	</nav>

	<main class="content">
		{@render children()}
	</main>
</div>

<style>
	/* Phone: content + fixed bottom tab bar. */
	.shell {
		min-height: 100dvh;
		padding-bottom: calc(var(--nav-height) + env(safe-area-inset-bottom));
	}

	.content {
		width: 100%;
		max-width: var(--content-max);
		margin: 0 auto;
		padding: var(--space-4);
	}

	.nav {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 20;
		background: var(--color-bg-raised);
		border-top: var(--px) solid var(--color-border);
		box-shadow: 0 calc(var(--px) * -1) 0 0 var(--color-border-dark);
		padding-bottom: env(safe-area-inset-bottom);
	}

	.nav__brand,
	.nav__logout {
		display: none;
	}

	.nav__list {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.nav__list li {
		flex: 1 0 72px;
	}

	.nav__link {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		height: var(--nav-height);
		padding: var(--space-1);
		color: var(--color-text-muted);
		font-family: var(--font-pixel);
		font-size: var(--text-xs);
		letter-spacing: 0.04em;
		text-decoration: none;
	}

	.nav__link:hover {
		color: var(--color-text);
	}

	.nav__link--active {
		color: var(--color-accent);
		background: var(--color-surface);
		box-shadow: inset 0 var(--px) 0 0 var(--color-accent);
	}

	/* Tablet / laptop: persistent side nav. */
	@media (min-width: 768px) {
		.shell {
			display: grid;
			grid-template-columns: var(--sidebar-width) 1fr;
			padding-bottom: 0;
		}

		.nav {
			position: sticky;
			inset: 0 auto auto 0;
			display: flex;
			flex-direction: column;
			height: 100dvh;
			padding: var(--space-4) 0;
			border-top: 0;
			border-right: var(--px) solid var(--color-border);
			box-shadow: var(--px) 0 0 0 var(--color-border-dark);
		}

		.nav__brand {
			display: grid;
			gap: var(--space-2);
			padding: 0 var(--space-4) var(--space-4);
		}

		.nav__title {
			font-family: var(--font-pixel);
			font-size: var(--text-lg);
			color: var(--color-accent);
			text-shadow: 2px 2px 0 var(--color-border-dark);
		}

		.nav__user {
			font-size: var(--text-sm);
			color: var(--color-text-muted);
		}

		.nav__role {
			font-family: var(--font-pixel);
			color: var(--color-text);
		}

		.nav__list {
			flex-direction: column;
			flex: 1;
			overflow: visible auto;
		}

		.nav__list li {
			flex: 0 0 auto;
		}

		.nav__link {
			flex-direction: row;
			justify-content: flex-start;
			gap: var(--space-3);
			height: auto;
			min-height: var(--tap-target);
			padding: var(--space-2) var(--space-4);
			font-size: var(--text-md);
		}

		.nav__link--active {
			box-shadow: inset var(--px) 0 0 0 var(--color-accent);
		}

		.nav__logout {
			display: block;
			padding: var(--space-3) var(--space-4) 0;
			color: var(--color-text-muted);
			font-family: var(--font-pixel);
			font-size: var(--text-sm);
		}

		.content {
			padding: var(--space-5);
		}
	}
</style>
