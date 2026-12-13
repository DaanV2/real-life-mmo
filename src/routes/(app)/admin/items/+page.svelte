<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { inventoryErrorMessage } from '#lib/domain/inventory/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
		DividedList,
		EmptyState,
		Form,
		FormError,
		PageHeader,
		Panel,
		TextArea,
		TextInput
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, itemId: string | null) =>
		form && 'error' in form && form.action === action && form.itemId === itemId
			? inventoryErrorMessage(form.error)
			: null;
</script>

<svelte:head><title>{m.items_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.items_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
/>

<div class="items">
	<Panel title={m.items_new()} variant="accent">
		<Form action="?/create">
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
	</Panel>

	<Panel title={m.items_all()}>
		{#if data.items.length === 0}
			<EmptyState message={m.items_none()} />
		{:else}
			<DividedList>
				{#each data.items as item (item.id)}
					<li>
						<Form action="?/update">
							{#snippet children({ pending })}
								<input type="hidden" name="item_id" value={item.id} />
								<TextInput
									label={m.items_edit_named({ name: item.name })}
									name="name"
									required
									maxlength={60}
									defaultValue={item.name}
								/>
								<TextArea
									label={m.items_field_description()}
									name="description"
									rows={2}
									maxlength={500}
									defaultValue={item.description}
								/>
								<IconPicker legend={m.items_field_icon()} icons={data.icons} selected={item.icon} />
								<FormError message={errorFor('update', item.id) ?? errorFor('delete', item.id)} />
								<div class="buttons">
									<Button type="submit" variant="secondary" disabled={pending}>
										{m.items_save()}
									</Button>
									<ConfirmButton
										formaction="?/delete"
										message={m.items_delete_confirm({ name: item.name })}
										aria-label={m.items_delete_named({ name: item.name })}
									>
										{m.items_delete()}
									</ConfirmButton>
								</div>
							{/snippet}
						</Form>
					</li>
				{/each}
			</DividedList>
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

	.buttons {
		display: flex;
		gap: var(--space-3);
	}
</style>
