<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { inventoryErrorMessage } from '#lib/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Modal, Panel, closeOnSuccess } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Row = PageProps['data']['items'][number];

	let open = $state(false);
	/** The item being edited, or null while creating a new one. */
	let editing = $state<Row | null>(null);
	let filter = $state('');

	const rows = $derived(
		data.items.filter((item) =>
			`${item.name} ${item.description}`.toLowerCase().includes(filter.trim().toLowerCase())
		)
	);

	function show(item: Row | null) {
		editing = item;
		open = true;
	}

	const errorMessage = $derived(
		form && 'error' in form && (form.itemId ?? null) === (editing?.id ?? null)
			? inventoryErrorMessage(form.error)
			: null
	);
	const submit = closeOnSuccess(() => (open = false));
</script>

<svelte:head><title>{m.items_title()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back_to_admin()}</a></p>
<h1>{m.items_title()}</h1>

<Panel title={m.items_all()}>
	<div class="toolbar">
		<input
			type="search"
			bind:value={filter}
			placeholder={m.items_filter()}
			aria-label={m.items_filter()}
		/>
		<Button onclick={() => show(null)}>{m.items_new()}</Button>
	</div>

	{#if data.items.length === 0}
		<p class="muted">{m.items_none()}</p>
	{:else}
		<div class="table-wrap">
			<table class="table">
				<thead>
					<tr>
						<th scope="col"><span class="visually-hidden">{m.items_field_icon()}</span></th>
						<th scope="col">{m.items_col_item()}</th>
						<th scope="col" class="table__wide">{m.items_col_held()}</th>
						<th scope="col" class="table__wide">{m.items_col_made_by()}</th>
						<th scope="col"><span class="visually-hidden">{m.items_col_actions()}</span></th>
					</tr>
				</thead>
				<tbody>
					{#each rows as item (item.id)}
						<tr>
							<td>
								{#if item.iconUrl}
									<img class="table__icon" src={item.iconUrl} alt="" />
								{:else}
									<span class="table__glyph" aria-hidden="true">
										{item.name.charAt(0).toUpperCase()}
									</span>
								{/if}
							</td>
							<td>
								<span class="table__name">
									{item.name}
									{#if item.description}<span class="table__sub">{item.description}</span>{/if}
								</span>
							</td>
							<td class="table__wide">{item.holders}</td>
							<td class="table__wide">{item.madeBy ?? m.items_made_by_gm()}</td>
							<td class="table__actions">
								<Button
									variant="secondary"
									onclick={() => show(item)}
									aria-label={m.items_edit_named({ name: item.name })}
								>
									{m.admin_edit()}
								</Button>
							</td>
						</tr>
					{:else}
						<tr><td colspan="5" class="muted">{m.items_no_match()}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Panel>

<Modal bind:open title={editing ? m.items_edit_named({ name: editing.name }) : m.items_new()}>
	<form class="form" method="POST" action={editing ? '?/update' : '?/create'} use:enhance={submit}>
		{#if editing}<input type="hidden" name="item_id" value={editing.id} />{/if}
		<label>
			{m.items_field_name()}
			<input name="name" required maxlength="60" defaultValue={editing?.name ?? ''} />
		</label>
		<label>
			{m.items_field_description()}
			<textarea
				name="description"
				rows="3"
				maxlength="500"
				defaultValue={editing?.description ?? ''}></textarea>
		</label>
		<IconPicker legend={m.items_field_icon()} icons={data.icons} selected={editing?.icon ?? null} />
		{#if editing && editing.holders > 0}
			<p class="muted">{m.items_held_warning({ count: editing.holders })}</p>
		{/if}
		{#if errorMessage}<p class="form-error" role="alert">{errorMessage}</p>{/if}
		<div class="buttons">
			<Button type="submit">{editing ? m.items_save() : m.items_create()}</Button>
			{#if editing}
				<Button
					type="submit"
					variant="danger"
					formaction="?/delete"
					aria-label={m.items_delete_named({ name: editing.name })}
				>
					{m.items_delete()}
				</Button>
			{/if}
		</div>
	</form>
</Modal>

<style>
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
</style>
