<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { inventoryErrorMessage } from '#lib/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form, params }: PageProps = $props();

	const errorFor = (action: string) =>
		form && 'error' in form && form.action === action ? inventoryErrorMessage(form.error) : null;
</script>

<svelte:head>
	<title>{m.gm_inventory_title({ name: data.name })} · {m.app_name()}</title>
</svelte:head>

<p>
	<a href={resolve('/(app)/admin/characters/[id]', { id: params.id })}>{m.gm_inventory_back()}</a>
</p>
<h1>{m.gm_inventory_title({ name: data.name })}</h1>

<div class="inv">
	<Panel title={m.nav_inventory()} variant="accent">
		{#if data.inventory.length === 0}
			<p class="muted">{m.gm_inventory_empty()}</p>
		{:else}
			<ul class="list">
				{#each data.inventory as item (item.itemId)}
					<li>
						<form class="row" method="POST" action="?/take" use:enhance>
							<input type="hidden" name="item_id" value={item.itemId} />
							<span class="row__name">{item.name} × {item.quantity}</span>
							<input
								class="row__input"
								name="quantity"
								type="number"
								min="1"
								max={item.quantity}
								defaultValue="1"
								aria-label={m.gm_inventory_take_quantity({ name: item.name })}
							/>
							<Button type="submit" variant="danger">
								{m.gm_inventory_take({ name: item.name })}
							</Button>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
		{#if errorFor('take')}<p class="form-error" role="alert">{errorFor('take')}</p>{/if}
	</Panel>

	<Panel title={m.gm_inventory_give()}>
		{#if data.library.length === 0}
			<p class="muted">{m.gm_inventory_no_items_in_library()}</p>
			<a href={resolve('/(app)/admin/items')}>{m.items_link()}</a>
		{:else}
			<form class="form" method="POST" action="?/give" use:enhance>
				<label>
					{m.gm_inventory_item()}
					<select name="item_id" required>
						{#each data.library as item (item.id)}
							<option value={item.id}>{item.name}</option>
						{/each}
					</select>
				</label>
				<label>
					{m.gm_inventory_quantity()}
					<input name="quantity" type="number" min="1" max="9999" defaultValue="1" required />
				</label>
				{#if errorFor('give')}<p class="form-error" role="alert">{errorFor('give')}</p>{/if}
				<Button type="submit">{m.gm_inventory_give_submit()}</Button>
			</form>
		{/if}
	</Panel>

	<Panel title={m.inventory_purse()}>
		{#if data.currencies.length === 0}
			<p class="muted">{m.inventory_no_currencies()}</p>
			<a href={resolve('/(app)/admin/currencies')}>{m.currencies_link()}</a>
		{:else}
			<ul class="list">
				{#each data.currencies as coin (coin.id)}
					<li>
						<form class="row" method="POST" action="?/coin" use:enhance>
							<input type="hidden" name="currency_id" value={coin.id} />
							<span class="row__name">{coin.name}</span>
							<input
								class="row__input"
								name="amount"
								type="number"
								min="0"
								max="1000000"
								defaultValue={data.coins[coin.id] ?? 0}
								aria-label={m.inventory_coin_amount({ name: coin.name })}
							/>
							<Button type="submit" variant="secondary">{m.gm_inventory_coin_set()}</Button>
						</form>
					</li>
				{/each}
			</ul>
			{#if errorFor('coin')}<p class="form-error" role="alert">{errorFor('coin')}</p>{/if}
		{/if}
	</Panel>
</div>

<style>
	.inv {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.inv {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.list {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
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

	.muted {
		margin: 0;
		color: var(--color-text-muted);
	}
</style>
