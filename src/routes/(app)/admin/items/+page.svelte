<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { inventoryErrorMessage } from '#lib/domain/inventory/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
		EmptyState,
		Form,
		FormError,
		IconTile,
		Modal,
		PageHeader,
		Panel,
		Table,
		TextArea,
		TextInput
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, itemId: string | null) =>
		form && 'error' in form && form.action === action && form.itemId === itemId
			? inventoryErrorMessage(form.error)
			: null;

	const deleteError = $derived(
		form && 'error' in form && form.action === 'delete' ? inventoryErrorMessage(form.error) : null
	);

	let creating = $state(false);
	let editingId = $state<string | null>(null);
	const editing = $derived(data.items.find((item) => item.id === editingId) ?? null);
</script>

<svelte:head><title>{m.items_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.items_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
/>

<Panel title={m.items_all()}>
	{#snippet actions()}
		<Button onclick={() => (creating = true)}>{m.items_new()}</Button>
	{/snippet}
	{#if data.items.length === 0}
		<EmptyState message={m.items_none()} />
	{:else}
		<Table
			label={m.items_all()}
			columns={[
				{ label: m.items_col_item() },
				{ label: m.items_col_description() },
				{ label: m.table_actions(), hidden: true }
			]}
		>
			{#each data.items as item (item.id)}
				<tr>
					<th scope="row">
						<span class="name">
							<IconTile name={item.name} src={item.iconUrl} size="2rem" />
							{item.name}
						</span>
					</th>
					<td>{item.description}</td>
					<td class="table__actions">
						<div class="table__buttons">
							<Button
								variant="secondary"
								aria-label={m.items_edit_named({ name: item.name })}
								onclick={() => (editingId = item.id)}
							>
								{m.admin_edit()}
							</Button>
							<Form action="?/delete" bare>
								<input type="hidden" name="item_id" value={item.id} />
								<ConfirmButton
									formaction="?/delete"
									message={m.items_delete_confirm({ name: item.name })}
									aria-label={m.items_delete_named({ name: item.name })}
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

<Modal bind:open={creating} title={m.items_new()} closeLabel={m.modal_close()}>
	<Form action="?/create" onsuccess={() => (creating = false)}>
		{#snippet children({ pending })}
			<TextInput
				label={m.items_field_name()}
				name="name"
				required
				maxlength={60}
				defaultValue={form && 'name' in form && form.action === 'create' ? form.name : ''}
			/>
			<TextArea
				label={m.items_field_description()}
				name="description"
				rows={2}
				maxlength={500}
				defaultValue={form && 'description' in form && form.action === 'create'
					? form.description
					: ''}
			/>
			<IconPicker legend={m.items_field_icon()} icons={data.icons} />
			<FormError message={errorFor('create', null)} />
			<Button type="submit" disabled={pending}>{m.items_create()}</Button>
		{/snippet}
	</Form>
</Modal>

<Modal
	bind:open={() => editing !== null, (open) => !open && (editingId = null)}
	title={m.items_edit_named({ name: editing?.name ?? '' })}
	closeLabel={m.modal_close()}
>
	{#if editing}
		<Form action="?/update" onsuccess={() => (editingId = null)}>
			{#snippet children({ pending })}
				<input type="hidden" name="item_id" value={editing.id} />
				<TextInput
					label={m.items_field_name()}
					name="name"
					required
					maxlength={60}
					defaultValue={editing.name}
				/>
				<TextArea
					label={m.items_field_description()}
					name="description"
					rows={2}
					maxlength={500}
					defaultValue={editing.description}
				/>
				<IconPicker legend={m.items_field_icon()} icons={data.icons} selected={editing.icon} />
				<FormError message={errorFor('update', editing.id)} />
				<Button type="submit" disabled={pending}>{m.items_save()}</Button>
			{/snippet}
		</Form>
	{/if}
</Modal>

<style>
	.name {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
</style>
