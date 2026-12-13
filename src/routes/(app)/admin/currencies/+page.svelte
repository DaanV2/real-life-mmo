<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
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
		Select,
		TextInput
	} from '#lib/ui/index.ts';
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

<PageHeader
	title={m.currencies_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
	intro={m.currencies_hint()}
/>

<div class="currencies">
	<Panel title={m.currencies_new()} variant="accent">
		<Form action="?/create">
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

		<Form action="?/preset" class="presets">
			{#snippet children({ pending })}
				<h4>{m.currencies_presets()}</h4>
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

	<Panel title={m.currencies_list()}>
		{#if data.currencies.length === 0}
			<EmptyState message={m.currencies_none()} />
		{:else}
			<DividedList>
				{#each data.currencies as coin (coin.id)}
					<li>
						<Form action="?/update">
							{#snippet children({ pending })}
								<input type="hidden" name="currency_id" value={coin.id} />
								<TextInput
									label={m.currencies_edit_named({ name: coin.name })}
									name="name"
									required
									maxlength={30}
									defaultValue={coin.name}
								/>
								<TextInput
									label={m.currencies_field_abbreviation()}
									name="abbreviation"
									maxlength={6}
									defaultValue={coin.abbreviation}
								/>
								<TextInput
									label={m.currencies_field_value()}
									name="value"
									type="number"
									inputmode="numeric"
									min={1}
									defaultValue={coin.value}
									required
								/>
								<FormError message={errorFor('update', coin.id) ?? errorFor('delete', coin.id)} />
								<div class="buttons">
									<Button type="submit" variant="secondary" disabled={pending}>
										{m.items_save()}
									</Button>
									<ConfirmButton
										formaction="?/delete"
										message={m.currencies_delete_confirm({ name: coin.name })}
										aria-label={m.currencies_delete_named({ name: coin.name })}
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

	:global(.presets) {
		margin-top: var(--space-5);
	}

	.buttons {
		display: flex;
		gap: var(--space-3);
	}
</style>
