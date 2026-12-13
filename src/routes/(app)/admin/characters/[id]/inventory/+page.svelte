<script lang="ts">
	import { resolve } from '$app/paths';
	import { inventoryErrorMessage } from '#lib/domain/inventory/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
		EmptyState,
		Form,
		FormError,
		PageHeader,
		Panel,
		Select,
		Table,
		TextInput
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form, params }: PageProps = $props();

	const errorFor = (action: string) =>
		form && 'error' in form && form.action === action ? inventoryErrorMessage(form.error) : null;
</script>

<svelte:head>
	<title>{m.gm_inventory_title({ name: data.name })} · {m.app_name()}</title>
</svelte:head>

<PageHeader
	title={m.gm_inventory_title({ name: data.name })}
	backHref={resolve('/(app)/admin/characters/[id]', { id: params.id })}
	backLabel={m.gm_inventory_back()}
/>

<div class="inv">
	<Panel title={m.nav_inventory()} variant="accent">
		{#if data.inventory.length === 0}
			<EmptyState message={m.gm_inventory_empty()} />
		{:else}
			<Table
				label={m.nav_inventory()}
				columns={[
					{ label: m.items_col_item() },
					{ label: m.gm_inventory_quantity() },
					{ label: m.table_actions(), hidden: true }
				]}
			>
				{#each data.inventory as item (item.itemId)}
					<tr>
						<th scope="row">{item.name}</th>
						<td data-label={m.gm_inventory_quantity()}>{item.quantity}</td>
						<td class="table__actions">
							<Form action="?/take" bare>
								{#snippet children({ pending })}
									<div class="table__buttons">
										<input type="hidden" name="item_id" value={item.itemId} />
										<input
											class="row__input"
											name="quantity"
											type="number"
											min="1"
											max={item.quantity}
											defaultValue="1"
											aria-label={m.gm_inventory_take_quantity({ name: item.name })}
										/>
										<Button
											type="submit"
											variant="danger"
											disabled={pending}
											aria-label={m.gm_inventory_take({ name: item.name })}
										>
											{m.gm_inventory_take_submit()}
										</Button>
									</div>
								{/snippet}
							</Form>
						</td>
					</tr>
				{/each}
			</Table>
		{/if}
		<FormError message={errorFor('take')} />
	</Panel>

	<Panel title={m.gm_inventory_give()}>
		{#if data.library.length === 0}
			<EmptyState message={m.gm_inventory_no_items_in_library()}>
				<a href={resolve('/(app)/admin/items')}>{m.items_link()}</a>
			</EmptyState>
		{:else}
			<Form action="?/give">
				{#snippet children({ pending })}
					<Select label={m.gm_inventory_item()} name="item_id" required>
						{#each data.library as item (item.id)}
							<option value={item.id}>{item.name}</option>
						{/each}
					</Select>
					<TextInput
						label={m.gm_inventory_quantity()}
						name="quantity"
						type="number"
						min={1}
						max={9999}
						defaultValue="1"
						required
					/>
					<FormError message={errorFor('give')} />
					<Button type="submit" disabled={pending}>{m.gm_inventory_give_submit()}</Button>
				{/snippet}
			</Form>
		{/if}
	</Panel>

	<Panel title={m.inventory_purse()}>
		{#if data.currencies.length === 0}
			<EmptyState message={m.inventory_no_currencies()}>
				<a href={resolve('/(app)/admin/currencies')}>{m.currencies_link()}</a>
			</EmptyState>
		{:else}
			<Table
				label={m.inventory_purse()}
				columns={[{ label: m.currencies_col_name() }, { label: m.table_actions(), hidden: true }]}
			>
				{#each data.currencies as coin (coin.id)}
					<tr>
						<th scope="row">{coin.name}</th>
						<td class="table__actions">
							<Form action="?/coin" bare>
								{#snippet children({ pending })}
									<div class="table__buttons">
										<input type="hidden" name="currency_id" value={coin.id} />
										<input
											class="row__input"
											name="amount"
											type="number"
											min="0"
											max="1000000"
											defaultValue={data.coins[coin.id] ?? 0}
											aria-label={m.inventory_coin_amount({ name: coin.name })}
										/>
										<Button type="submit" variant="secondary" disabled={pending}>
											{m.gm_inventory_coin_set()}
										</Button>
									</div>
								{/snippet}
							</Form>
						</td>
					</tr>
				{/each}
			</Table>
			<FormError message={errorFor('coin')} />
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

	.row__input {
		width: 5rem;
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
