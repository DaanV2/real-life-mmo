<script lang="ts">
	import { formatCoin } from '#lib/domain/currency/currency.ts';
	import { inventoryErrorMessage } from '#lib/domain/inventory/inventory-errors.ts';
	import { createChangeTracker } from '#lib/platform/feedback.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { play } from '#lib/platform/sound.svelte.ts';
	import {
		Badge,
		Button,
		EmptyState,
		Form,
		FormError,
		PageHeader,
		Panel,
		Slot
	} from '#lib/ui/index.ts';
	import { pop } from '#lib/ui/motion.ts';
	import type { TradeSideView } from '#lib/server/trades.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const error = $derived(form && 'error' in form ? inventoryErrorMessage(form.error) : null);
	const trade = $derived(data.active ? data.trade : null);

	// A trade that just finished (not one already shown when the page loaded) gets a jingle.
	const recentChanged = createChangeTracker<string | null>();
	$effect(() => {
		const status = data.active ? (data.recent?.status ?? null) : null;
		if (recentChanged(status) && status === 'completed') play('trade');
	});

	function offeredQuantity(side: TradeSideView, itemId: string): number {
		return side.items.find((item) => item.itemId === itemId)?.quantity ?? 0;
	}

	function offeredCoins(side: TradeSideView, currencyId: string): number {
		return side.coins.find((coin) => coin.id === currencyId)?.amount ?? 0;
	}

	function badge(side: TradeSideView): string {
		if (side.accepted) return m.trade_status_accepted();
		return side.locked ? m.trade_status_locked() : m.trade_status_open();
	}
</script>

<svelte:head><title>{m.nav_trade()} · {m.app_name()}</title></svelte:head>

<PageHeader title={m.nav_trade()} />

{#snippet offer(side: TradeSideView)}
	<ul class="offer">
		{#each side.items as item (item.itemId)}
			<li>
				<Slot item={{ name: item.name, icon: item.icon ?? undefined, quantity: item.quantity }} />
			</li>
		{/each}
	</ul>
	{#if side.items.length === 0 && side.coins.length === 0}
		<EmptyState message={m.trade_nothing_offered()} />
	{/if}
	{#each side.coins as coin (coin.id)}
		<p class="gold">{formatCoin(coin.amount, coin)}</p>
	{/each}
{/snippet}

{#if !data.active}
	<Panel variant="inset"><p>{m.trade_gm_note()}</p></Panel>
{:else if trade}
	<h2 class="partner">{m.trade_with({ name: trade.partner.name })}</h2>
	<div class="table">
		<Panel title={m.trade_your_offer()} variant="accent">
			<p class="status" data-testid="my-status">
				<Badge variant="neutral">{badge(trade.mine)}</Badge>
			</p>
			{@render offer(trade.mine)}
		</Panel>
		<Panel title={m.trade_their_offer({ name: trade.partner.name })}>
			<p class="status" data-testid="their-status">
				<Badge variant="neutral">{badge(trade.theirs)}</Badge>
			</p>
			{@render offer(trade.theirs)}
		</Panel>
	</div>

	<Panel title={m.trade_pick_items()}>
		<p class="muted">{m.trade_hint_choose()}</p>
		<ul class="rows">
			{#each data.inventory as item (item.itemId)}
				<li>
					<Form action="?/offer" bare class="trade-row">
						<input type="hidden" name="item_id" value={item.itemId} />
						<span class="row__name">{item.name} ({item.quantity})</span>
						<input
							class="row__input"
							name="quantity"
							type="number"
							inputmode="numeric"
							min="0"
							max={item.quantity}
							defaultValue={offeredQuantity(trade.mine, item.itemId)}
							aria-label={m.trade_offer_quantity({ name: item.name })}
						/>
						<Button type="submit" variant="secondary">{m.trade_set_offer()}</Button>
					</Form>
				</li>
			{/each}
		</ul>
		{#each data.currencies as coin (coin.id)}
			<Form action="?/offerCoin" bare class="trade-row">
				<input type="hidden" name="currency_id" value={coin.id} />
				<span class="row__name">{coin.name} ({data.coins[coin.id] ?? 0})</span>
				<input
					class="row__input"
					name="amount"
					type="number"
					inputmode="numeric"
					min="0"
					max={data.coins[coin.id] ?? 0}
					defaultValue={offeredCoins(trade.mine, coin.id)}
					aria-label={m.trade_offer_coin({ name: coin.name })}
				/>
				<Button type="submit" variant="secondary">{m.trade_offer_coin_submit()}</Button>
			</Form>
		{/each}
	</Panel>

	<FormError message={error} />

	<p class="muted hint" role="status">
		{#if trade.mine.accepted}
			{m.trade_hint_waiting_accept()}
		{:else if trade.canAccept}
			{m.trade_hint_can_accept()}
		{:else}
			{m.trade_hint_waiting_lock()}
		{/if}
	</p>

	<div class="actions">
		{#if trade.mine.locked}
			<Form action="?/unlock" bare>
				<Button type="submit" variant="secondary">{m.trade_unlock()}</Button>
			</Form>
		{:else}
			<Form action="?/lock" bare>
				<Button type="submit" variant="secondary">{m.trade_lock()}</Button>
			</Form>
		{/if}
		<Form action="?/accept" bare>
			<Button type="submit" disabled={!trade.canAccept || trade.mine.accepted}>
				{m.trade_accept()}
			</Button>
		</Form>
		<Form action="?/cancel" bare>
			<Button type="submit" variant="danger">{m.trade_cancel()}</Button>
		</Form>
	</div>
{:else}
	{#if data.recent}
		<p class="notice" role="status" transition:pop>
			{data.recent.status === 'completed'
				? m.trade_completed({ name: data.recent.partnerName })
				: m.trade_cancelled({ name: data.recent.partnerName })}
		</p>
	{/if}
	<Panel title={m.trade_start_title()}>
		{#if data.partners.length === 0}
			<EmptyState message={m.trade_no_partners()} />
		{:else}
			<ul class="rows">
				{#each data.partners as partner (partner.id)}
					<li>
						<Form action="?/start" bare class="trade-row">
							<input type="hidden" name="partner_id" value={partner.id} />
							<span class="row__name">{partner.name}</span>
							<Button
								type="submit"
								variant="secondary"
								aria-label={m.trade_start_with({ name: partner.name })}
							>
								{m.nav_trade()}
							</Button>
						</Form>
					</li>
				{/each}
			</ul>
		{/if}
		<FormError message={error} />
	</Panel>
{/if}

<style>
	.partner {
		margin: 0 0 var(--space-3);
		font-family: var(--font-display);
		color: var(--color-accent-strong);
	}

	.table {
		display: grid;
		gap: var(--space-4);
		margin-bottom: var(--space-4);
	}

	@media (min-width: 768px) {
		.table {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.offer {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0 0 var(--space-2);
		padding: 0;
		list-style: none;
	}

	.rows {
		display: grid;
		gap: var(--space-2);
		margin: var(--space-3) 0;
		padding: 0;
		list-style: none;
	}

	:global(.trade-row) {
		display: grid;
		grid-template-columns: 1fr 5rem auto;
		align-items: center;
		gap: var(--space-3);
	}

	.row__input {
		min-width: 0;
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		font: inherit;
	}

	.row__input:focus-visible {
		outline: none;
		border-color: var(--color-accent);
		box-shadow: 0 0 0 3px var(--color-glow);
	}

	.status {
		margin: 0 0 var(--space-2);
	}

	.gold {
		margin: 0;
		font-family: var(--font-display);
		color: var(--color-hope);
	}

	.notice {
		margin: 0 0 var(--space-4);
		padding: var(--space-2) var(--space-3);
		border-left: 3px solid var(--color-accent);
		background: var(--color-surface);
	}

	.hint {
		margin-top: var(--space-4);
	}

	/* Equal-width buttons that wrap as a tidy grid on a phone. */
	.actions {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		gap: var(--space-3);
		margin-top: var(--space-4);
	}

	.actions :global(button) {
		width: 100%;
	}
</style>
