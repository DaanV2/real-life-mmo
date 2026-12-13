<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatCoin } from '#lib/domain/currency/currency.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { TradeSideView } from '#lib/server/trades.ts';
	import { Badge, EmptyState, PageHeader, Panel, Slot } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function status(side: TradeSideView): string {
		if (side.accepted) return m.trade_status_accepted();
		return side.locked ? m.trade_status_locked() : m.trade_status_open();
	}
</script>

<svelte:head><title>{m.trades_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.trades_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
	intro={m.trades_hint()}
/>

{#snippet side(name: string, offer: TradeSideView)}
	<section class="side" aria-label={name}>
		<h3 class="side__name">{name}</h3>
		<p class="status"><Badge variant="neutral">{status(offer)}</Badge></p>
		<ul class="offer">
			{#each offer.items as item (item.itemId)}
				<li>
					<Slot item={{ name: item.name, icon: item.icon ?? undefined, quantity: item.quantity }} />
				</li>
			{/each}
		</ul>
		{#if offer.items.length === 0 && offer.coins.length === 0}
			<EmptyState message={m.trade_nothing_offered()} />
		{/if}
		{#each offer.coins as coin (coin.id)}
			<p class="gold">{formatCoin(coin.amount, coin)}</p>
		{/each}
	</section>
{/snippet}

{#if data.trades.length === 0}
	<Panel variant="inset"><EmptyState message={m.trades_none()} /></Panel>
{:else}
	<ul class="trades">
		{#each data.trades as trade (trade.id)}
			<li>
				<Panel title={m.trades_between({ a: trade.initiator.name, b: trade.partner.name })}>
					<div class="table">
						{@render side(trade.initiator.name, trade.initiator)}
						{@render side(trade.partner.name, trade.partner)}
					</div>
				</Panel>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.trades {
		display: grid;
		gap: var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.table {
		display: grid;
		gap: var(--space-4);
	}

	@media (min-width: 768px) {
		.table {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.side__name {
		margin: 0 0 var(--space-2);
		font-family: var(--font-display);
		color: var(--color-accent-strong);
	}

	.status {
		margin: 0 0 var(--space-2);
	}

	.offer {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0 0 var(--space-2);
		padding: 0;
		list-style: none;
	}

	.gold {
		margin: 0;
		font-family: var(--font-display);
		color: var(--color-hope);
	}
</style>
