<script lang="ts">
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import CombatLog from '#lib/components/CombatLog.svelte';
	import TurnOrder from '#lib/components/TurnOrder.svelte';
	import {
		COMBATANT_NAME_MAX,
		INITIATIVE_MAX,
		INITIATIVE_MIN,
		queueOrder,
		type CombatError,
		type CombatantView
	} from '#lib/domain/combat/initiative.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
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

	const errors: Record<CombatError, () => string> = {
		combat_name: m.error_combat_name,
		combat_initiative: m.error_combat_initiative,
		combat_invalid: m.error_combat_invalid
	};

	const state = $derived(data.state);
	const queue = $derived(state ? queueOrder(state.combatants) : []);
	const otherMode = $derived(data.defaultMode === 'ordered' ? 'spotlight' : 'ordered');
</script>

{#snippet startForm(mode: 'ordered' | 'spotlight', primary: boolean)}
	<Form action="?/start" bare>
		<input type="hidden" name="mode" value={mode} />
		<Button type="submit" variant={primary ? 'primary' : 'secondary'}>
			{mode === 'ordered' ? m.initiative_start_ordered() : m.initiative_start_spotlight()}
		</Button>
	</Form>
{/snippet}

{#snippet post(
	action: string,
	label: string,
	fields: Record<string, string>,
	variant?: 'secondary' | 'ghost' | 'danger',
	aria?: string
)}
	<Form action={`?/${action}`} bare>
		{#each Object.entries(fields) as [name, value] (name)}
			<input type="hidden" {name} {value} />
		{/each}
		<Button type="submit" {variant} aria-label={aria}>{label}</Button>
	</Form>
{/snippet}

<svelte:head><title>{m.nav_initiative()} · {m.app_name()}</title></svelte:head>

<PageHeader title={m.nav_initiative()} />

{#if form && 'error' in form && form.error}
	<FormError message={errors[form.error]?.()} />
{/if}

{#if !state || !state.active}
	<Panel variant="inset">
		<p>{m.initiative_none()}</p>
		{#if data.isGm && state}
			<p class="hint">{m.initiative_start_hint()}</p>
			<div class="row">
				{@render startForm(data.defaultMode, true)}
				{@render startForm(otherMode, false)}
			</div>
		{/if}
	</Panel>
{:else}
	<div class="layout">
		<Panel
			title={`${m.initiative_round({ round: state.round })} · ${
				state.mode === 'spotlight' ? m.initiative_mode_spotlight() : m.initiative_mode_ordered()
			}`}
			variant="accent"
		>
			{#if data.isGm}
				<div class="row">
					{#if state.mode === 'ordered'}
						{@render post('next', m.initiative_next_turn(), {})}
					{:else}
						{@render post('round', m.initiative_next_round(), {})}
					{/if}
					<Form action="?/end" bare>
						<ConfirmButton
							message={m.initiative_end_confirm()}
							formaction="?/end"
							confirmLabel={m.initiative_end()}
						>
							{m.initiative_end()}
						</ConfirmButton>
					</Form>
				</div>
			{:else}
				<p class="hint">{m.initiative_readonly()}</p>
			{/if}

			{#if state.mode === 'spotlight'}
				<div class="fear">
					<span class="fear__label">{m.initiative_fear()}</span>
					<strong class="fear__value" role="status" aria-label={m.initiative_fear()}>
						{state.fear}
					</strong>
					{#if data.isGm}
						{@render post('fear', m.initiative_fear_down(), { delta: '-1' }, 'secondary')}
						{@render post('fear', m.initiative_fear_up(), { delta: '1' }, 'secondary')}
					{/if}
				</div>
			{/if}
		</Panel>

		<Panel title={m.initiative_order()}>
			<TurnOrder
				combatants={state.combatants}
				activeId={state.activeCombatantId}
				showInitiative={state.mode === 'ordered'}
			>
				{#snippet controls(c: CombatantView)}
					{#if data.isGm}
						{#if state.mode === 'ordered'}
							<Form action="?/initiative" bare class="initiative-set">
								<input type="hidden" name="id" value={c.id} />
								<input
									class="number"
									name="initiative"
									inputmode="numeric"
									aria-label={m.initiative_set_named({ name: c.name })}
									defaultValue={String(c.initiative)}
									min={INITIATIVE_MIN}
									max={INITIATIVE_MAX}
								/>
								<Button type="submit" variant="secondary">{m.initiative_set()}</Button>
							</Form>
							{@render post(
								'move',
								'↑',
								{ id: c.id, direction: 'up' },
								'ghost',
								m.initiative_up_named({ name: c.name })
							)}
							{@render post(
								'move',
								'↓',
								{ id: c.id, direction: 'down' },
								'ghost',
								m.initiative_down_named({ name: c.name })
							)}
						{:else}
							<Form action="?/spotlight" bare>
								<input type="hidden" name="id" value={c.id} />
								<Button
									type="submit"
									variant="secondary"
									aria-label={m.initiative_give_named({ name: c.name })}
								>
									{m.initiative_give()}
								</Button>
							</Form>
						{/if}
						<Form action="?/remove" bare>
							<input type="hidden" name="id" value={c.id} />
							<Button
								type="submit"
								variant="ghost"
								aria-label={m.initiative_remove_named({ name: c.name })}
							>
								×
							</Button>
						</Form>
					{/if}
				{/snippet}
			</TurnOrder>
		</Panel>

		{#if state.mode === 'spotlight'}
			<Panel title={m.initiative_queue()}>
				{#if queue.length === 0}
					<EmptyState message={m.initiative_queue_empty()} />
				{:else}
					<ol class="queue">
						{#each queue as c (c.id)}<li>{c.name}</li>{/each}
					</ol>
					{#if data.isGm}
						{@render post('queue', m.initiative_next_queue(), {}, 'secondary')}
					{/if}
				{/if}
			</Panel>
		{/if}

		{#if data.isGm}
			<Panel title={m.initiative_add()}>
				<Form action="?/add">
					<TextInput label={m.initiative_npc_name()} name="name" maxlength={COMBATANT_NAME_MAX} />
					<TextInput
						label={m.initiative_value()}
						name="initiative"
						inputmode="numeric"
						defaultValue="0"
					/>
					<Button type="submit">{m.initiative_add_npc()}</Button>
				</Form>
				{#if data.addable.length > 0}
					<Form action="?/add">
						<Select label={m.initiative_character()} name="userId">
							{#each data.addable as who (who.userId)}
								<option value={who.userId}>{who.name}</option>
							{/each}
						</Select>
						<TextInput
							label={m.initiative_value()}
							name="initiative"
							inputmode="numeric"
							defaultValue="0"
						/>
						<Button type="submit" variant="secondary">{m.initiative_add_character()}</Button>
					</Form>
				{/if}
			</Panel>
		{/if}
	</div>
{/if}

{#if state}
	<div class="log"><CombatLog log={state.log} /></div>
{/if}

<style>
	.layout {
		display: grid;
		gap: var(--space-4);
		margin-bottom: var(--space-4);
	}

	@media (min-width: 1024px) {
		.layout {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}

	.hint {
		color: var(--color-text-muted);
	}

	.fear {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}

	.fear__label {
		font-family: var(--font-display);
		color: var(--color-text-muted);
	}

	.fear__value {
		font-family: var(--font-display);
		font-size: var(--text-2xl);
		color: var(--color-accent);
	}

	:global(.initiative-set) {
		display: flex;
		gap: var(--space-2);
		align-items: end;
	}

	.number {
		width: 5rem;
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
	}

	.queue {
		margin: 0 0 var(--space-3);
		padding-left: var(--space-5);
	}
</style>
