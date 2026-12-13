<script lang="ts">
	import { totalValue, type CoinType, type Coins } from '#lib/domain/currency/currency.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, EmptyState, Form, FormError, Panel } from '#lib/ui/index.ts';

	interface Props {
		currencies: CoinType[];
		coins: Coins;
		/** Why the last coin change failed. */
		error: string | null;
		class?: string;
	}

	let { currencies, coins, error, class: cls }: Props = $props();
</script>

<Panel title={m.inventory_purse()} class={cls}>
	{#if currencies.length === 0}
		<EmptyState message={m.inventory_no_currencies()} />
	{:else}
		<ul class="coins">
			{#each currencies as coin (coin.id)}
				<li>
					<Form action="?/coin" bare class="coin">
						<input type="hidden" name="currency_id" value={coin.id} />
						<span class="coin__name">{coin.name}</span>
						<input
							class="coin__input"
							name="amount"
							type="number"
							inputmode="numeric"
							min="0"
							max="1000000"
							defaultValue={coins[coin.id] ?? 0}
							aria-label={m.inventory_coin_amount({ name: coin.name })}
						/>
						<Button type="submit" variant="secondary">{m.inventory_coin_set()}</Button>
					</Form>
				</li>
			{/each}
		</ul>
		{#if currencies.length > 1}
			<p class="muted">
				{m.inventory_coin_total({ value: totalValue(coins, currencies) })}
			</p>
		{/if}
		<FormError message={error} />
	{/if}
</Panel>

<style>
	.coins {
		display: grid;
		gap: var(--space-2);
		margin: 0 0 var(--space-3);
		padding: 0;
		list-style: none;
	}

	.coins :global(.coin) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 6rem auto;
		align-items: center;
		gap: var(--space-3);
	}

	.coin__input {
		min-width: 0;
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		font: inherit;
	}
</style>
