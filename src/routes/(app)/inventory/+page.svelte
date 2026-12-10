<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { totalValue } from '#lib/currency.ts';
	import { inventoryErrorMessage } from '#lib/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Modal, Panel, Slot, closeOnSuccess } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, itemId: string | null = null) =>
		form && 'error' in form && form.action === action && (form.itemId ?? null) === itemId
			? inventoryErrorMessage(form.error)
			: null;

	/** At least this many slots are drawn so the backpack looks like a grid even when empty. */
	const MIN_SLOTS = 12;

	let selectedId = $state<string | null>(null);
	let addOpen = $state(false);
	let createOpen = $state(false);
	let editOpen = $state(false);
	const closeAdd = closeOnSuccess(() => (addOpen = false));
	const closeCreate = closeOnSuccess(() => (createOpen = false));
	const closeEdit = closeOnSuccess(() => (editOpen = false));
	const items = $derived(data.inventory?.items ?? []);
	const selected = $derived(items.find((item) => item.itemId === selectedId) ?? null);
	const emptySlots = $derived(
		Array.from({ length: Math.max(0, MIN_SLOTS - items.length) }, (_, i) => i)
	);
</script>

<svelte:head><title>{m.nav_inventory()} · {m.app_name()}</title></svelte:head>

{#if !data.inventory}
	<h1>{m.nav_inventory()}</h1>
	<Panel variant="inset"><p>{m.inventory_gm_note()}</p></Panel>
{:else}
	<h1>{m.nav_inventory()}</h1>

	<div class="inventory">
		<Panel title={m.inventory_grid()} class="inv-pack">
			<ul class="grid">
				{#each items as item (item.itemId)}
					<li>
						<Slot
							item={{
								name: item.name,
								icon: item.icon ?? undefined,
								quantity: item.quantity,
								equipped: item.equipped
							}}
							equippedLabel={m.inventory_equipped_short()}
							selected={item.itemId === selectedId}
							onclick={() => (selectedId = item.itemId === selectedId ? null : item.itemId)}
						/>
					</li>
				{/each}
				{#each emptySlots as i (i)}
					<li><Slot emptyLabel={m.inventory_empty_slot()} /></li>
				{/each}
			</ul>
			{#if items.length === 0}<p class="muted">{m.inventory_empty()}</p>{/if}
		</Panel>

		<Panel title={m.inventory_details()} variant="inset" aria-live="polite" class="inv-details">
			{#if selected}
				<div class="details__head">
					{#if selected.icon}
						<img class="details__icon" src={selected.icon} alt="" width="64" height="64" />
					{/if}
					<div>
						<h3 class="details__name">{selected.name}</h3>
						<p class="muted">{m.inventory_owned({ quantity: selected.quantity })}</p>
						{#if selected.equipped}<p class="muted">{m.inventory_equipped_status()}</p>{/if}
					</div>
				</div>
				<p>{selected.description || m.inventory_no_description()}</p>
				<form method="POST" action="?/equip" use:enhance>
					<input type="hidden" name="item_id" value={selected.itemId} />
					<input type="hidden" name="equipped" value={String(!selected.equipped)} />
					<Button type="submit" variant="secondary">
						{selected.equipped ? m.inventory_unequip() : m.inventory_equip()}
					</Button>
				</form>
				{#if errorFor('equip')}<p class="form-error" role="alert">{errorFor('equip')}</p>{/if}

				<form class="qty" method="POST" action="?/quantity" use:enhance>
					<input type="hidden" name="item_id" value={selected.itemId} />
					<label>
						{m.inventory_quantity_label()}
						<input
							name="quantity"
							type="number"
							inputmode="numeric"
							min="0"
							max="9999"
							defaultValue={selected.quantity}
						/>
					</label>
					<Button type="submit" variant="secondary">{m.inventory_quantity_set()}</Button>
				</form>
				<p class="muted">{m.inventory_quantity_hint()}</p>
				{#if errorFor('quantity', selected.itemId)}
					<p class="form-error" role="alert">{errorFor('quantity', selected.itemId)}</p>
				{/if}

				{#if selected.editable}
					<Button variant="secondary" onclick={() => (editOpen = true)}>
						{m.inventory_edit_item()}
					</Button>
				{:else}
					<p class="muted">{m.inventory_item_locked()}</p>
				{/if}
			{:else}
				<p class="muted">{m.inventory_select()}</p>
			{/if}
			<p><a href={resolve('/(app)/trade')}>{m.inventory_trade_link()}</a></p>
		</Panel>

		<Panel title={m.inventory_purse()} class="inv-purse">
			{#if data.inventory.currencies.length === 0}
				<p class="muted">{m.inventory_no_currencies()}</p>
			{:else}
				<ul class="coins">
					{#each data.inventory.currencies as coin (coin.id)}
						<li>
							<form class="coin" method="POST" action="?/coin" use:enhance>
								<input type="hidden" name="currency_id" value={coin.id} />
								<span class="coin__name">{coin.name}</span>
								<input
									class="coin__input"
									name="amount"
									type="number"
									inputmode="numeric"
									min="0"
									max="1000000"
									defaultValue={data.inventory.coins[coin.id] ?? 0}
									aria-label={m.inventory_coin_amount({ name: coin.name })}
								/>
								<Button type="submit" variant="secondary">{m.inventory_coin_set()}</Button>
							</form>
						</li>
					{/each}
				</ul>
				{#if data.inventory.currencies.length > 1}
					<p class="muted">
						{m.inventory_coin_total({
							value: totalValue(data.inventory.coins, data.inventory.currencies)
						})}
					</p>
				{/if}
				{#if errorFor('coin')}<p class="form-error" role="alert">{errorFor('coin')}</p>{/if}
			{/if}
		</Panel>

		<Panel title={m.inventory_add_title()} variant="accent" class="inv-add">
			<div class="add-buttons">
				{#if data.inventory.library.length > 0}
					<Button variant="secondary" onclick={() => (addOpen = true)}>
						<Icon name="plus" size={20} />{m.inventory_add_library()}
					</Button>
				{/if}
				<Button variant="secondary" onclick={() => (createOpen = true)}>
					<Icon name="plus" size={20} />{m.inventory_create_title()}
				</Button>
			</div>
		</Panel>
	</div>

	<Modal bind:open={addOpen} title={m.inventory_add_library()}>
		<form class="form" method="POST" action="?/add" use:enhance={closeAdd}>
			<label>
				{m.gm_inventory_item()}
				<select name="item_id" required>
					{#each data.inventory.library as item (item.id)}
						<option value={item.id}>{item.name}</option>
					{/each}
				</select>
			</label>
			<label>
				{m.gm_inventory_quantity()}
				<input name="quantity" type="number" min="1" max="9999" defaultValue="1" required />
			</label>
			{#if errorFor('add')}<p class="form-error" role="alert">{errorFor('add')}</p>{/if}
			<Button type="submit">{m.inventory_add_submit()}</Button>
		</form>
	</Modal>

	<Modal bind:open={createOpen} title={m.inventory_create_title()}>
		<form class="form" method="POST" action="?/create" use:enhance={closeCreate}>
			<label>
				{m.items_field_name()}
				<input
					name="name"
					required
					maxlength="60"
					defaultValue={form && 'name' in form && form.action === 'create' ? String(form.name) : ''}
				/>
			</label>
			<label>
				{m.items_field_description()}
				<textarea
					name="description"
					rows="2"
					maxlength="500"
					defaultValue={form && 'description' in form && form.action === 'create'
						? String(form.description)
						: ''}></textarea>
			</label>
			<label>
				{m.gm_inventory_quantity()}
				<input name="quantity" type="number" min="1" max="9999" defaultValue="1" required />
			</label>
			<IconPicker legend={m.items_field_icon()} icons={data.inventory.icons} />
			{#if errorFor('create')}<p class="form-error" role="alert">{errorFor('create')}</p>{/if}
			<Button type="submit">{m.inventory_create_submit()}</Button>
		</form>
	</Modal>

	{#if selected?.editable}
		<Modal bind:open={editOpen} title={m.inventory_edit_item()}>
			<form class="form" method="POST" action="?/update" use:enhance={closeEdit}>
				<input type="hidden" name="item_id" value={selected.itemId} />
				<label>
					{m.items_field_name()}
					<input name="name" required maxlength="60" defaultValue={selected.name} />
				</label>
				<label>
					{m.items_field_description()}
					<textarea name="description" rows="2" maxlength="500" defaultValue={selected.description}
					></textarea>
				</label>
				<IconPicker
					legend={m.items_field_icon()}
					icons={data.inventory.icons}
					selected={selected.iconFile}
				/>
				{#if errorFor('update', selected.itemId) || errorFor('delete', selected.itemId)}
					<p class="form-error" role="alert">
						{errorFor('update', selected.itemId) ?? errorFor('delete', selected.itemId)}
					</p>
				{/if}
				<div class="buttons">
					<Button type="submit">{m.items_save()}</Button>
					<Button type="submit" variant="danger" formaction="?/delete">
						{m.inventory_delete_item()}
					</Button>
				</div>
			</form>
		</Modal>
	{/if}
{/if}

<style>
	.inventory {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.inventory {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			grid-template-areas:
				'pack details'
				'pack purse'
				'pack add';
			grid-template-rows: auto auto 1fr;
			align-items: start;
		}

		.inventory :global(.inv-pack) {
			grid-area: pack;
		}

		.inventory :global(.inv-details) {
			grid-area: details;
		}

		.inventory :global(.inv-purse) {
			grid-area: purse;
		}

		.inventory :global(.inv-add) {
			grid-area: add;
		}
	}

	.add-buttons {
		display: grid;
		gap: var(--space-3);
	}

	.qty {
		display: flex;
		align-items: end;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}

	.qty label {
		flex: 1;
	}

	.buttons {
		display: flex;
		gap: var(--space-3);
	}

	.coins {
		display: grid;
		gap: var(--space-2);
		margin: 0 0 var(--space-3);
		padding: 0;
		list-style: none;
	}

	.coin {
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

	.details__head {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		margin-bottom: var(--space-3);
	}

	.details__icon {
		flex: none;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.details__name {
		margin: 0;
		font-family: var(--font-display);
		color: var(--color-accent-strong);
	}
</style>
