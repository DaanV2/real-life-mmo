<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
		Form,
		FormError,
		Modal,
		Panel,
		Select,
		TextArea,
		TextInput
	} from '#lib/ui/index.ts';

	interface Props {
		/** The campaign's shared items. */
		library: Array<{ id: string; name: string }>;
		icons: Array<{ name: string; url: string }>;
		/** Why the last "add from library" failed. */
		addError: string | null;
		/** Why the last "create item" failed. */
		createError: string | null;
		/** What the player typed before a failed create. */
		createName: string | undefined;
		createDescription: string;
		class?: string;
	}

	let {
		library,
		icons,
		addError,
		createError,
		createName,
		createDescription,
		class: cls
	}: Props = $props();

	let creating = $state(false);
</script>

<Panel title={m.inventory_add_title()} variant="accent" class={cls}>
	{#if library.length > 0}
		<details class="disclosure" open={!!addError}>
			<summary class="disclosure__button">
				<Icon name="plus" size={20} />{m.inventory_add_library()}
			</summary>
			<Form action="?/add">
				{#snippet children({ pending })}
					<Select label={m.gm_inventory_item()} name="item_id" required>
						{#each library as item (item.id)}
							<option value={item.id}>{item.name}</option>
						{/each}
					</Select>
					<TextInput
						label={m.gm_inventory_quantity()}
						name="quantity"
						type="number"
						min="1"
						max="9999"
						defaultValue="1"
						required
					/>
					<FormError message={addError} />
					<Button type="submit" disabled={pending} variant="secondary">
						{m.inventory_add_submit()}
					</Button>
				{/snippet}
			</Form>
		</details>
	{/if}

	<Button block variant="secondary" onclick={() => (creating = true)}>
		<Icon name="plus" size={20} />{m.inventory_create_title()}
	</Button>

	<Modal bind:open={creating} title={m.inventory_create_title()} closeLabel={m.modal_close()}>
		<Form action="?/create" onsuccess={() => (creating = false)}>
			{#snippet children({ pending })}
				<TextInput
					label={m.items_field_name()}
					name="name"
					required
					maxlength={60}
					defaultValue={createName}
				/>
				<TextArea
					label={m.items_field_description()}
					name="description"
					rows={2}
					maxlength={500}
					defaultValue={createDescription}
				/>
				<TextInput
					label={m.gm_inventory_quantity()}
					name="quantity"
					type="number"
					min="1"
					max="9999"
					defaultValue="1"
					required
				/>
				<IconPicker legend={m.items_field_icon()} {icons} />
				<FormError message={createError} />
				<Button type="submit" disabled={pending}>{m.inventory_create_submit()}</Button>
			{/snippet}
		</Form>
	</Modal>
</Panel>

<style>
	/* A button-shaped disclosure keeps the library form out of the way until it is needed. */
	.disclosure {
		margin-bottom: var(--space-3);
	}

	.disclosure__button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: 0 var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-2);
		font-family: var(--font-display);
		font-weight: 600;
		cursor: pointer;
		list-style: none;
	}

	.disclosure__button::-webkit-details-marker {
		display: none;
	}

	.disclosure__button :global(svg) {
		color: var(--color-accent);
	}

	.disclosure[open] .disclosure__button {
		margin-bottom: var(--space-4);
	}
</style>
