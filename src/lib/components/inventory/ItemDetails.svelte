<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Form, FormError, Panel, TextArea, TextInput } from '#lib/ui/index.ts';

	interface Props {
		/** The stack picked in the backpack, if any. */
		selected: {
			itemId: string;
			name: string;
			description: string;
			quantity: number;
			icon: string | null;
			equipped: boolean;
			editable: boolean;
			iconFile: string | null;
		} | null;
		/** Uploaded item icons for the edit form. */
		icons: Array<{ name: string; url: string }>;
		/** Message of the last failed action for this item, or null. */
		errorFor: (action: string, itemId?: string | null) => string | null;
		class?: string;
	}

	let { selected, icons, errorFor, class: cls }: Props = $props();
</script>

<Panel title={m.inventory_details()} variant="inset" aria-live="polite" class={cls}>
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
		<Form action="?/equip" bare>
			<input type="hidden" name="item_id" value={selected.itemId} />
			<input type="hidden" name="equipped" value={String(!selected.equipped)} />
			<Button type="submit" variant="secondary">
				{selected.equipped ? m.inventory_unequip() : m.inventory_equip()}
			</Button>
		</Form>
		<FormError message={errorFor('equip')} />

		<Form action="?/quantity" class="qty">
			<input type="hidden" name="item_id" value={selected.itemId} />
			<TextInput
				label={m.inventory_quantity_label()}
				name="quantity"
				type="number"
				inputmode="numeric"
				min="0"
				max="9999"
				defaultValue={selected.quantity}
			/>
			<Button type="submit" variant="secondary">{m.inventory_quantity_set()}</Button>
		</Form>
		<p class="muted">{m.inventory_quantity_hint()}</p>
		<FormError message={errorFor('quantity', selected.itemId)} />

		{#if selected.editable}
			<Form action="?/update">
				<h4>{m.inventory_edit_item()}</h4>
				<input type="hidden" name="item_id" value={selected.itemId} />
				<TextInput
					label={m.items_field_name()}
					name="name"
					required
					maxlength={60}
					defaultValue={selected.name}
				/>
				<TextArea
					label={m.items_field_description()}
					name="description"
					rows={2}
					maxlength={500}
					defaultValue={selected.description}
				/>
				<IconPicker legend={m.items_field_icon()} {icons} selected={selected.iconFile} />
				<FormError
					message={errorFor('update', selected.itemId) ?? errorFor('delete', selected.itemId)}
				/>
				<div class="buttons">
					<Button type="submit" variant="secondary">{m.items_save()}</Button>
					<ConfirmButton
						message={m.items_delete_confirm({ name: selected.name })}
						formaction="?/delete"
					>
						{m.inventory_delete_item()}
					</ConfirmButton>
				</div>
			</Form>
		{:else}
			<p class="muted">{m.inventory_item_locked()}</p>
		{/if}
	{:else}
		<p class="muted">{m.inventory_select()}</p>
	{/if}
	<p><a href={resolve('/(app)/trade')}>{m.inventory_trade_link()}</a></p>
</Panel>

<style>
	:global(.form.qty) {
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}

	.buttons {
		display: flex;
		gap: var(--space-3);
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
