<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import { inventoryErrorMessage } from '#lib/domain/inventory/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
		EmptyState,
		Form,
		FormError,
		Modal,
		PageHeader,
		Panel,
		Select,
		Table,
		TextInput
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, currencyId: string | null) =>
		form && 'error' in form && form.action === action && form.currencyId === currencyId
			? inventoryErrorMessage(form.error)
			: null;

	const deleteError = $derived(
		form && 'error' in form && form.action === 'delete' ? inventoryErrorMessage(form.error) : null
	);

	let creating = $state(false);
	let editingId = $state<string | null>(null);
	const editing = $derived(data.currencies.find((coin) => coin.id === editingId) ?? null);

	const presetLabels: Record<string, () => string> = {
		gold: m.currencies_preset_gold,
		dnd: m.currencies_preset_dnd,
		daggerheart: m.currencies_preset_daggerheart
	};
</script>

<svelte:head><title>{m.currencies_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.currencies_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
	intro={m.currencies_hint()}
/>

<div class="currencies">
	<Panel title={m.currencies_list()}>
		{#snippet actions()}
			<Button onclick={() => (creating = true)}>{m.currencies_new()}</Button>
		{/snippet}
		{#if data.currencies.length === 0}
			<EmptyState message={m.currencies_none()} />
		{:else}
			<Table
				label={m.currencies_list()}
				columns={[
					{ label: m.currencies_col_name() },
					{ label: m.currencies_col_abbreviation() },
					{ label: m.currencies_col_value() },
					{ label: m.table_actions(), hidden: true }
				]}
			>
				{#each data.currencies as coin (coin.id)}
					<tr>
						<th scope="row">{coin.name}</th>
						<td data-label={m.currencies_col_abbreviation()}>{coin.abbreviation}</td>
						<td data-label={m.currencies_col_value()}>{coin.value}</td>
						<td class="table__actions">
							<div class="table__buttons">
								<Button
									variant="secondary"
									aria-label={m.currencies_edit_named({ name: coin.name })}
									onclick={() => (editingId = coin.id)}
								>
									{m.admin_edit()}
								</Button>
								<Form action="?/delete" bare>
									<input type="hidden" name="currency_id" value={coin.id} />
									<ConfirmButton
										formaction="?/delete"
										message={m.currencies_delete_confirm({ name: coin.name })}
										aria-label={m.currencies_delete_named({ name: coin.name })}
									>
										{m.items_delete()}
									</ConfirmButton>
								</Form>
							</div>
						</td>
					</tr>
				{/each}
			</Table>
		{/if}
		<FormError message={deleteError} />
	</Panel>

	<Panel title={m.currencies_presets()}>
		<Form action="?/preset">
			{#snippet children({ pending })}
				<Select label={m.currencies_preset_label()} name="preset">
					{#each data.presets as preset (preset)}
						<option value={preset}>{presetLabels[preset]?.() ?? preset}</option>
					{/each}
				</Select>
				<FormError message={errorFor('preset', null)} />
				<Button type="submit" variant="secondary" disabled={pending}>
					{m.currencies_preset_add()}
				</Button>
			{/snippet}
		</Form>
	</Panel>
</div>

<Modal bind:open={creating} title={m.currencies_new()} closeLabel={m.modal_close()}>
	<Form action="?/create" onsuccess={() => (creating = false)}>
		{#snippet children({ pending })}
			<TextInput label={m.currencies_field_name()} name="name" required maxlength={30} />
			<TextInput label={m.currencies_field_abbreviation()} name="abbreviation" maxlength={6} />
			<TextInput
				label={m.currencies_field_value()}
				name="value"
				type="number"
				inputmode="numeric"
				min={1}
				defaultValue="1"
				required
			/>
			<FormError message={errorFor('create', null)} />
			<Button type="submit" disabled={pending}>{m.currencies_create()}</Button>
		{/snippet}
	</Form>
</Modal>

<Modal
	bind:open={() => editing !== null, (open) => !open && (editingId = null)}
	title={m.currencies_edit_named({ name: editing?.name ?? '' })}
	closeLabel={m.modal_close()}
>
	{#if editing}
		<Form action="?/update" onsuccess={() => (editingId = null)}>
			{#snippet children({ pending })}
				<input type="hidden" name="currency_id" value={editing.id} />
				<TextInput
					label={m.currencies_field_name()}
					name="name"
					required
					maxlength={30}
					defaultValue={editing.name}
				/>
				<TextInput
					label={m.currencies_field_abbreviation()}
					name="abbreviation"
					maxlength={6}
					defaultValue={editing.abbreviation}
				/>
				<TextInput
					label={m.currencies_field_value()}
					name="value"
					type="number"
					inputmode="numeric"
					min={1}
					defaultValue={editing.value}
					required
				/>
				<FormError message={errorFor('update', editing.id)} />
				<Button type="submit" disabled={pending}>{m.items_save()}</Button>
			{/snippet}
		</Form>
	{/if}
</Modal>

<style>
	.currencies {
		display: grid;
		gap: var(--space-5);
	}
</style>
