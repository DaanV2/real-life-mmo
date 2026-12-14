<script lang="ts">
	import LiveUpdates from '#lib/components/LiveUpdates.svelte';
	import MinigameNotices from '#lib/components/shell/MinigameNotices.svelte';
	import SideNav from '#lib/components/shell/SideNav.svelte';
	import TabBar from '#lib/components/shell/TabBar.svelte';
	import { navItemsFor, splitForPhone } from '#lib/platform/nav.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const items = $derived(data.user ? navItemsFor(data.user.role) : []);
	const phone = $derived(
		data.user ? splitForPhone(items, data.user.role) : { primary: [], more: [] }
	);
	const roleLabel = $derived(
		data.user?.role === 'gm'
			? m.role_gm()
			: data.user?.role === 'display'
				? m.role_display()
				: m.role_player()
	);
</script>

<LiveUpdates selfId={data.user?.id ?? null} />

<div class="shell">
	<SideNav
		{items}
		userName={data.user?.displayName}
		{roleLabel}
		unreadChat={data.unreadChat}
		theme={data.theme}
	/>

	<main class="content">
		{#if data.user}
			<MinigameNotices role={data.user.role} notices={data.minigameNotices} />
		{/if}
		{@render children()}
	</main>

	<TabBar
		primary={phone.primary}
		more={phone.more}
		userName={data.user?.displayName}
		{roleLabel}
		unreadChat={data.unreadChat}
		theme={data.theme}
	/>
</div>

<style>
	/*
	 * Three shells, chosen by screen size and shape:
	 *   side nav  - wide and tall enough (tablet, laptop)
	 *   bottom bar - narrow screens (phone, portrait)
	 *   side rail - short screens (phone in landscape), so the bar does not eat the height
	 */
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

	/* Side rail: short screens, such as a phone held sideways. The bar moves to the left edge. */
	@media (orientation: landscape) and (max-height: 520px) {
		.shell {
			padding-bottom: 0;
			padding-left: calc(var(--rail-width) + env(safe-area-inset-left));
		}

		.content {
			padding: var(--space-3) var(--space-4);
		}
	}

	/* Tablet / laptop: persistent glass side nav (needs room: tall enough for its items). */
	@media (min-width: 768px) and (min-height: 521px) {
		.shell {
			display: grid;
			grid-template-columns: var(--sidebar-width) 1fr;
			padding: 0;
		}

		.content {
			padding: var(--space-6) var(--space-5);
		}
	}
</style>
