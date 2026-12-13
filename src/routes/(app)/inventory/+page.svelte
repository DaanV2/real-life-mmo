<script lang="ts">
	import AddItemPanel from '#lib/components/inventory/AddItemPanel.svelte';
	import CoinPurse from '#lib/components/inventory/CoinPurse.svelte';
	import ItemDetails from '#lib/components/inventory/ItemDetails.svelte';
	import { inventoryErrorMessage } from '#lib/domain/inventory/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { EmptyState, PageHeader, Panel, Slot } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, itemId: string | null = null) =>
		form && 'error' in form && form.action === action && (form.itemId ?? null) === itemId
			? inventoryErrorMessage(form.error)
			: null;

	/** At least this many slots are drawn so the backpack looks like a grid even when empty. */
	const MIN_SLOTS = 12;

	let selectedId = $state<string | null>(null);
	const items = $derived(data.inventory?.items ?? []);
	const selected = $derived(items.find((item) => item.itemId === selectedId) ?? null);
	const emptySlots = $derived(
		Array.from({ length: Math.max(0, MIN_SLOTS - items.length) }, (_, i) => i)
	);
</script>

<svelte:head><title>{m.nav_inventory()} · {m.app_name()}</title></svelte:head>

{#if !data.inventory}
	<PageHeader title={m.nav_inventory()} />
	<Panel variant="inset"><p>{m.inventory_gm_note()}</p></Panel>
{:else}
	<PageHeader title={m.nav_inventory()} />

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
			{#if items.length === 0}<EmptyState message={m.inventory_empty()} />{/if}
		</Panel>

		<ItemDetails {selected} icons={data.inventory.icons} {errorFor} class="inv-details" />

		<CoinPurse
			currencies={data.inventory.currencies}
			coins={data.inventory.coins}
			error={errorFor('coin')}
			class="inv-purse"
		/>

		<AddItemPanel
			library={data.inventory.library}
			icons={data.inventory.icons}
			addError={errorFor('add')}
			createError={errorFor('create')}
			createName={form && 'name' in form && form.action === 'create' ? String(form.name) : ''}
			createDescription={form && 'description' in form && form.action === 'create'
				? String(form.description)
				: ''}
			class="inv-add"
		/>
	</div>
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

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(56px, 1fr));
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
		--slot-size: 100%;
	}

	/* Slots need the 44px tap target; 56px cells keep them comfortable. */
	.grid :global(.slot) {
		min-height: var(--tap-target);
	}
</style>
