<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { inventoryErrorMessage } from '#lib/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Modal, Panel, closeOnSuccess } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Coin = PageProps['data']['currencies'][number];

	let open = $state(false);
	/** The coin being edited, or null while adding a new one. */
	let editing = $state<Coin | null>(null);

	function show(coin: Coin | null) {
		editing = coin;
		open = true;
	}

	const errorFor = (action: string, currencyId: string | null) =>
		form && 'error' in form && form.action === action && form.currencyId === currencyId
			? inventoryErrorMessage(form.error)
			: null;
	const modalError = $derived(
		editing
			? (errorFor('update', editing.id) ?? errorFor('delete', editing.id))
			: errorFor('create', null)
	);
	const submit = closeOnSuccess(() => (open = false));

	const presetLabels: Record<string, () => string> = {
		gold: m.currencies_preset_gold,
		dnd: m.currencies_preset_dnd,
		daggerheart: m.currencies_preset_daggerheart
	};
</script>

<svelte:head><title>{m.currencies_title()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back_to_admin()}</a></p>
<h1>{m.currencies_title()}</h1>
<p class="muted hint">{m.currencies_hint()}</p>

<div class="currencies">
	<Panel title={m.currencies_list()}>
		<div class="toolbar">
			<span></span>
			<Button onclick={() => show(null)}>{m.currencies_new()}</Button>
		</div>
		{#if data.currencies.length === 0}
			<p class="muted">{m.currencies_none()}</p>
		{:else}
			<div class="table-wrap">
				<table class="table">
					<thead>
						<tr>
							<th scope="col">{m.currencies_field_name()}</th>
							<th scope="col">{m.currencies_col_label()}</th>
							<th scope="col">{m.currencies_col_worth()}</th>
							<th scope="col"><span class="visually-hidden">{m.items_col_actions()}</span></th>
						</tr>
					</thead>
					<tbody>
						{#each data.currencies as coin (coin.id)}
							<tr>
								<td><span class="table__name">{coin.name}</span></td>
								<td>{coin.abbreviation || '–'}</td>
								<td>{coin.value}</td>
								<td class="table__actions">
									<Button
										variant="secondary"
										onclick={() => show(coin)}
										aria-label={m.currencies_edit_named({ name: coin.name })}
									>
										{m.admin_edit()}
									</Button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</Panel>

	<Panel title={m.currencies_presets()}>
		<form class="form" method="POST" action="?/preset" use:enhance>
			<label>
				{m.currencies_preset_label()}
				<select name="preset">
					{#each data.presets as preset (preset)}
						<option value={preset}>{presetLabels[preset]?.() ?? preset}</option>
					{/each}
				</select>
			</label>
			{#if errorFor('preset', null)}
				<p class="form-error" role="alert">{errorFor('preset', null)}</p>
			{/if}
			<Button type="submit" variant="secondary">{m.currencies_preset_add()}</Button>
		</form>
	</Panel>
</div>

<Modal
	bind:open
	title={editing ? m.currencies_edit_title({ name: editing.name }) : m.currencies_new()}
>
	<form class="form" method="POST" action={editing ? '?/update' : '?/create'} use:enhance={submit}>
		{#if editing}<input type="hidden" name="currency_id" value={editing.id} />{/if}
		<label>
			{m.currencies_field_name()}
			<input name="name" required maxlength="30" defaultValue={editing?.name ?? ''} />
		</label>
		<label>
			{m.currencies_field_abbreviation()}
			<input name="abbreviation" maxlength="6" defaultValue={editing?.abbreviation ?? ''} />
		</label>
		<label>
			{m.currencies_field_value()}
			<input
				name="value"
				type="number"
				inputmode="numeric"
				min="1"
				defaultValue={editing?.value ?? 1}
				required
			/>
		</label>
		{#if modalError}<p class="form-error" role="alert">{modalError}</p>{/if}
		<div class="buttons">
			<Button type="submit">{editing ? m.items_save() : m.currencies_create()}</Button>
			{#if editing}
				<Button
					type="submit"
					variant="danger"
					formaction="?/delete"
					aria-label={m.currencies_delete_named({ name: editing.name })}
				>
					{m.items_delete()}
				</Button>
			{/if}
		</div>
	</form>
</Modal>

<style>
	.currencies {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.currencies {
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
			align-items: start;
		}
	}

	.hint {
		margin-bottom: var(--space-4);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
</style>
