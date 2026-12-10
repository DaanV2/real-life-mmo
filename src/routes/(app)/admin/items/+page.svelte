<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { inventoryErrorMessage } from '#lib/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, itemId: string | null) =>
		form && 'error' in form && form.action === action && form.itemId === itemId
			? inventoryErrorMessage(form.error)
			: null;
</script>

<svelte:head><title>{m.items_title()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back_to_admin()}</a></p>
<h1>{m.items_title()}</h1>

<div class="items">
	<Panel title={m.items_new()} variant="accent">
		<form class="form" method="POST" action="?/create" use:enhance>
			<label>
				{m.items_field_name()}
				<input
					name="name"
					required
					maxlength="60"
					defaultValue={form && 'name' in form && form.action === 'create' ? form.name : ''}
				/>
			</label>
			<label>
				{m.items_field_description()}
				<textarea
					name="description"
					rows="2"
					maxlength="500"
					defaultValue={form && 'description' in form && form.action === 'create'
						? form.description
						: ''}></textarea>
			</label>
			<IconPicker legend={m.items_field_icon()} icons={data.icons} />
			{#if errorFor('create', null)}
				<p class="form-error" role="alert">{errorFor('create', null)}</p>
			{/if}
			<Button type="submit">{m.items_create()}</Button>
		</form>
	</Panel>

	<Panel title={m.items_title()}>
		{#if data.items.length === 0}
			<p class="muted">{m.items_none()}</p>
		{:else}
			<ul class="list">
				{#each data.items as item (item.id)}
					<li class="list__item">
						<form class="form" method="POST" action="?/update" use:enhance>
							<input type="hidden" name="item_id" value={item.id} />
							<label>
								{m.items_edit_named({ name: item.name })}
								<input name="name" required maxlength="60" defaultValue={item.name} />
							</label>
							<label>
								{m.items_field_description()}
								<textarea
									name="description"
									rows="2"
									maxlength="500"
									defaultValue={item.description}></textarea>
							</label>
							<IconPicker legend={m.items_field_icon()} icons={data.icons} selected={item.icon} />
							{#if errorFor('update', item.id) || errorFor('delete', item.id)}
								<p class="form-error" role="alert">
									{errorFor('update', item.id) ?? errorFor('delete', item.id)}
								</p>
							{/if}
							<div class="buttons">
								<Button type="submit" variant="secondary">{m.items_save()}</Button>
								<Button
									type="submit"
									variant="danger"
									formaction="?/delete"
									aria-label={m.items_delete_named({ name: item.name })}
								>
									{m.items_delete()}
								</Button>
							</div>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
	</Panel>
</div>

<style>
	.items {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.items {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.list {
		display: grid;
		gap: var(--space-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.list__item {
		padding-bottom: var(--space-4);
		border-bottom: 1px solid var(--color-border);
	}

	.buttons {
		display: flex;
		gap: var(--space-3);
	}

	.muted {
		margin: 0;
		color: var(--color-text-muted);
	}
</style>
