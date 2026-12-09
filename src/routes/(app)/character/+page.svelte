<script lang="ts">
	import Placeholder from '#lib/components/Placeholder.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Bar, Button, Panel, Pips, Slot, Tabs, Tooltip, type SlotItem } from '#lib/ui/index.ts';

	// Temporary UI-kit preview until real character sheets land in milestone 2.
	let hope = $state(3);
	let stress = $state(2);
	let tab = $state('stats');
	const slots: Array<SlotItem | null> = [
		{ name: m.demo_item_blade() },
		{ name: m.demo_item_draught(), quantity: 3 },
		null,
		{ name: m.demo_item_rope() },
		null,
		null
	];
	let selected = $state(0);
</script>

<Placeholder title={m.nav_character()}>
	<div class="preview">
		<Panel title={m.demo_name()}>
			<div class="stack">
				<Bar label={m.demo_hp()} value={14} max={20} color="hp" />
				<Bar label={m.demo_mana()} value={6} max={12} color="mana" segments={12} />
				<Pips
					label={m.demo_hope()}
					value={hope}
					max={6}
					color="hope"
					onchange={(v: number) => (hope = v)}
				/>
				<Pips label={m.demo_stress()} value={stress} max={6} color="stress" />
			</div>
		</Panel>

		<Tabs
			label={m.demo_sheet()}
			bind:value={tab}
			tabs={[
				{ id: 'stats', label: m.demo_tab_stats() },
				{ id: 'bag', label: m.demo_tab_bag() }
			]}
		>
			{#snippet children(active)}
				{#if active === 'stats'}
					<p>
						<Tooltip text={m.demo_agility_tip()}>
							<Button variant="secondary">{m.demo_agility()}</Button>
						</Tooltip>
						<Button variant="secondary" onclick={() => (stress = Math.min(6, stress + 1))}>
							{m.demo_mark_stress()}
						</Button>
					</p>
				{:else}
					<div class="grid">
						{#each slots as item, i (i)}
							<Slot
								{item}
								emptyLabel={m.demo_empty_slot()}
								selected={selected === i}
								onclick={() => (selected = i)}
							/>
						{/each}
					</div>
				{/if}
			{/snippet}
		</Tabs>
	</div>
</Placeholder>

<style>
	.preview {
		display: grid;
		gap: var(--space-5);
		margin-top: var(--space-5);
	}

	@media (min-width: 1024px) {
		.preview {
			grid-template-columns: 1fr 1fr;
			align-items: start;
		}
	}

	.stack {
		display: grid;
		gap: var(--space-3);
	}

	.grid {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
</style>
