<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel } from '#lib/ui/index.ts';

	interface Props {
		/** The tools needing a campaign are hidden without one. */
		hasCampaign: boolean;
	}

	let { hasCampaign }: Props = $props();

	// Everything the GM can open from here.
	const tools = $derived(
		[
			{
				href: resolve('/(app)/admin/tv'),
				icon: 'display' as const,
				title: m.tv_title,
				hint: m.admin_tool_tv
			},
			{
				href: resolve('/(app)/admin/scenes'),
				icon: 'scene' as const,
				title: m.admin_scenes,
				hint: m.admin_tool_scenes
			},
			{
				href: resolve('/(app)/admin/minigames'),
				icon: 'minigame' as const,
				title: m.minigames_title,
				hint: m.admin_tool_minigames
			},
			{
				href: resolve('/(app)/admin/items'),
				icon: 'inventory' as const,
				title: m.items_title,
				hint: m.admin_tool_items
			},
			{
				href: resolve('/(app)/admin/currencies'),
				icon: 'coin' as const,
				title: m.currencies_title,
				hint: m.admin_tool_currencies
			},
			{
				href: resolve('/(app)/admin/trades'),
				icon: 'trade' as const,
				title: m.trades_title,
				hint: m.admin_tool_trades
			},
			{
				href: resolve('/(app)/admin/templates'),
				icon: 'rules' as const,
				title: m.tpl_title,
				hint: m.admin_tool_templates
			},
			{
				href: resolve('/(app)/uploads'),
				icon: 'upload' as const,
				title: m.nav_uploads,
				hint: m.admin_tool_uploads
			},
			{
				href: resolve('/(app)/admin/data'),
				icon: 'data' as const,
				title: m.data_title,
				hint: m.admin_tool_data
			},
			{
				href: resolve('/display'),
				icon: 'display' as const,
				title: m.nav_display,
				hint: m.admin_tool_display
			}
		].filter(
			(tool) => hasCampaign || !/\/(tv|scenes|minigames|items|currencies|trades)$/.test(tool.href)
		)
	);
</script>

<div class="tools">
	<Panel title={m.admin_table_tools()}>
		<ul class="tool-grid">
			{#each tools as tool (tool.href)}
				<li>
					<a class="tool" href={tool.href}>
						<Icon name={tool.icon} size={28} />
						<span class="tool__text">
							<strong>{tool.title()}</strong>
							<span class="tool__hint">{tool.hint()}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</Panel>
</div>

<style>
	/* GM tools: one grid of tiles in the admin colour instead of a panel per link. */
	.tools {
		grid-column: 1 / -1;
	}

	.tool-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tool {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		height: 100%;
		min-height: var(--tap-target);
		padding: var(--space-3);
		border: 1px solid var(--color-admin-dark);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		text-decoration: none;
	}

	.tool :global(svg) {
		flex: none;
		color: var(--color-admin);
	}

	@media (hover: hover) {
		.tool:hover {
			border-color: var(--color-admin);
		}
	}

	.tool__text {
		display: grid;
		min-width: 0;
	}

	.tool__hint {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}
</style>
