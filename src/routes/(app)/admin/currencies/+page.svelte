<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { inventoryErrorMessage } from '#lib/inventory-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string, currencyId: string | null) =>
		form && 'error' in form && form.action === action && form.currencyId === currencyId
			? inventoryErrorMessage(form.error)
			: null;

	const presetLabels: Record<string, () => string> = {
		gold: m.currencies_preset_gold,
		dnd: m.currencies_preset_dnd,
		daggerheart: m.currencies_preset_daggerheart
	};
</script>

<svelte:head><title>{m.currencies_title()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back_to_admin()}</a></p>
<h1>{m.currencies_title()}</h1>
<p class="muted">{m.currencies_hint()}</p>

<div class="currencies">
	<Panel title={m.currencies_new()} variant="accent">
		<form class="form" method="POST" action="?/create" use:enhance>
			<label>
				{m.currencies_field_name()}
				<input name="name" required maxlength="30" />
			</label>
			<label>
				{m.currencies_field_abbreviation()}
				<input name="abbreviation" maxlength="6" />
			</label>
			<label>
				{m.currencies_field_value()}
				<input name="value" type="number" inputmode="numeric" min="1" defaultValue="1" required />
			</label>
			{#if errorFor('create', null)}
				<p class="form-error" role="alert">{errorFor('create', null)}</p>
			{/if}
			<Button type="submit">{m.currencies_create()}</Button>
		</form>

		<form class="form presets" method="POST" action="?/preset" use:enhance>
			<h4>{m.currencies_presets()}</h4>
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

	<Panel title={m.currencies_list()}>
		{#if data.currencies.length === 0}
			<p class="muted">{m.currencies_none()}</p>
		{:else}
			<ul class="list">
				{#each data.currencies as coin (coin.id)}
					<li class="list__item">
						<form class="form" method="POST" action="?/update" use:enhance>
							<input type="hidden" name="currency_id" value={coin.id} />
							<label>
								{m.currencies_edit_named({ name: coin.name })}
								<input name="name" required maxlength="30" defaultValue={coin.name} />
							</label>
							<label>
								{m.currencies_field_abbreviation()}
								<input name="abbreviation" maxlength="6" defaultValue={coin.abbreviation} />
							</label>
							<label>
								{m.currencies_field_value()}
								<input
									name="value"
									type="number"
									inputmode="numeric"
									min="1"
									defaultValue={coin.value}
									required
								/>
							</label>
							{#if errorFor('update', coin.id) || errorFor('delete', coin.id)}
								<p class="form-error" role="alert">
									{errorFor('update', coin.id) ?? errorFor('delete', coin.id)}
								</p>
							{/if}
							<div class="buttons">
								<Button type="submit" variant="secondary">{m.items_save()}</Button>
								<Button
									type="submit"
									variant="danger"
									formaction="?/delete"
									aria-label={m.currencies_delete_named({ name: coin.name })}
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
	.currencies {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.currencies {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.presets {
		margin-top: var(--space-5);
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
		margin: 0 0 var(--space-4);
		color: var(--color-text-muted);
	}
</style>
