<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel, Slot } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** At least this many slots are drawn so the backpack looks like a grid even when empty. */
	const MIN_SLOTS = 20;

	let selectedId = $state<string | null>(null);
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
		<Panel title={m.inventory_grid()}>
			<p class="gold">
				<span class="gold__label">{m.inventory_gold()}</span>
				<output class="gold__value">{data.inventory.gold}</output>
			</p>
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

		<Panel title={m.inventory_details()} variant="inset" aria-live="polite">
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
			{:else}
				<p class="muted">{m.inventory_select()}</p>
			{/if}
			<p><a href={resolve('/(app)/trade')}>{m.inventory_trade_link()}</a></p>
		</Panel>
	</div>
{/if}

<style>
	.inventory {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 768px) {
		.inventory {
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
			align-items: start;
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

	.gold {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
		margin: 0 0 var(--space-3);
	}

	.gold__label {
		font-family: var(--font-display);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.gold__value {
		font-family: var(--font-display);
		font-size: var(--text-xl);
		color: var(--color-hope);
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

	.muted {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}
</style>
