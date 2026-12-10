<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import LiveUpdates from '#lib/components/LiveUpdates.svelte';
	import SoundToggle from '#lib/components/SoundToggle.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { badgeLabel } from '#lib/chat.ts';
	import { isActive, navItemsFor, splitForPhone } from '#lib/nav.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const items = $derived(data.user ? navItemsFor(data.user.role) : []);
	const phone = $derived(
		data.user ? splitForPhone(items, data.user.role) : { primary: [], more: [] }
	);
	const moreActive = $derived(phone.more.some((item) => isActive(page.url.pathname, item.href)));
	const roleLabel = $derived(
		data.user?.role === 'gm'
			? m.role_gm()
			: data.user?.role === 'display'
				? m.role_display()
				: m.role_player()
	);

	let moreOpen = $state(false);
	afterNavigate(() => (moreOpen = false));
</script>

<LiveUpdates selfId={data.user?.id ?? null} />

{#snippet unread(href: string)}
	{#if href === '/chat' && data.unreadChat > 0}
		<span class="unread">
			<span aria-hidden="true">{badgeLabel(data.unreadChat)}</span>
			<span class="sr-only">{m.chat_unread({ count: data.unreadChat })}</span>
		</span>
	{/if}
{/snippet}

<svelte:window onkeydown={(e: KeyboardEvent) => e.key === 'Escape' && (moreOpen = false)} />

<div class="shell">
	<!-- Tablet / laptop: side nav with everything. -->
	<nav class="side" aria-label={m.nav_label()}>
		<div class="side__brand">
			<span class="side__title">{m.app_name()}</span>
			{#if data.user}
				<span class="side__user">{data.user.displayName}</span>
				<span class="side__role">{roleLabel}</span>
			{/if}
		</div>
		<ul class="side__list">
			{#each items as item (item.href)}
				{@const active = isActive(page.url.pathname, item.href)}
				<li>
					<a
						class={['link', active && 'link--active']}
						href={resolve(item.route)}
						aria-current={active ? 'page' : undefined}
					>
						<Icon name={item.icon} />
						<span>{item.label()}</span>
						{@render unread(item.href)}
					</a>
				</li>
			{/each}
		</ul>
		<div class="side__footer">
			<ThemeToggle theme={data.theme} />
			<SoundToggle />
			<a class="link link--quiet" href={resolve('/logout')}>
				<Icon name="logout" size={20} />
				<span>{m.nav_logout()}</span>
			</a>
		</div>
	</nav>

	<main class="content">
		{@render children()}
	</main>

	<!-- Phone: four tabs and a "More" sheet. -->
	<nav class="tabs" aria-label={m.nav_label_phone()}>
		{#if moreOpen}
			<div class="sheet" id="more-sheet">
				{#if data.user}
					<p class="sheet__user">
						<strong>{data.user.displayName}</strong>
						<span>{roleLabel}</span>
					</p>
				{/if}
				<ul>
					{#each phone.more as item (item.href)}
						{@const active = isActive(page.url.pathname, item.href)}
						<li>
							<a
								class={['link', active && 'link--active']}
								href={resolve(item.route)}
								aria-current={active ? 'page' : undefined}
							>
								<Icon name={item.icon} />
								<span>{item.label()}</span>
							</a>
						</li>
					{/each}
				</ul>
				<div class="sheet__footer">
					<ThemeToggle theme={data.theme} />
					<SoundToggle />
					<a class="link link--quiet" href={resolve('/logout')}>
						<Icon name="logout" size={20} />
						<span>{m.nav_logout()}</span>
					</a>
				</div>
			</div>
		{/if}
		<ul class="tabs__bar">
			{#each phone.primary as item (item.href)}
				{@const active = isActive(page.url.pathname, item.href)}
				<li>
					<a
						class={['tab', active && 'tab--active']}
						href={resolve(item.route)}
						aria-current={active ? 'page' : undefined}
					>
						<Icon name={item.icon} />
						<span>{item.label()}</span>
						{@render unread(item.href)}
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
</div>

<style>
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

	.link--quiet {
		font-weight: 400;
		font-size: var(--text-sm);
	}

	/* Unread chat badge on the Chat link/tab. */
	.unread {
		min-width: 1.25rem;
		padding: 0 var(--space-1);
		border-radius: var(--radius-control);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-size: var(--text-xs);
		font-weight: 700;
		line-height: 1.25rem;
		text-align: center;
	}

	.tab {
		position: relative;
	}

	.tab .unread {
		position: absolute;
		top: var(--space-1);
		left: calc(50% + 6px);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Phone bottom bar */
	.side {
		display: none;
	}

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
		grid-template-columns: repeat(5, 1fr);
	}

	.tab {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		width: 100%;
		height: var(--nav-height);
		padding: var(--space-1);
		border: 0;
		background: transparent;
		color: var(--color-text-muted);
		font: inherit;
		font-size: var(--text-xs);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.tab--active {
		color: var(--color-accent);
	}

	.tab--active :global(svg) {
		filter: drop-shadow(0 0 6px var(--color-glow));
	}

	.sheet {
		position: absolute;
		inset: auto var(--space-3) calc(100% + var(--space-2)) var(--space-3);
		display: grid;
		gap: var(--space-2);
		padding: var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-panel);
		background: var(--color-surface-solid);
		box-shadow: var(--shadow-panel);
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

	/* Tablet / laptop: persistent glass side nav. */
	@media (min-width: 768px) {
		.shell {
			display: grid;
			grid-template-columns: var(--sidebar-width) 1fr;
			padding-bottom: 0;
		}

		.tabs {
			display: none;
		}

		.side {
			position: sticky;
			top: 0;
			display: flex;
			flex-direction: column;
			gap: var(--space-4);
			height: 100dvh;
			padding: var(--space-5) var(--space-3);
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
			margin-bottom: var(--space-3);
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
			margin: 0;
			padding: 0;
			list-style: none;
			overflow-y: auto;
		}

		.side__footer {
			display: grid;
			gap: var(--space-1);
			padding-top: var(--space-3);
			border-top: 1px solid var(--color-border);
		}

		.content {
			padding: var(--space-6) var(--space-5);
		}
	}
</style>
