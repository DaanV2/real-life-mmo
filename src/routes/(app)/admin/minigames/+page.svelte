<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import ParamFields from '#lib/components/minigames/ParamFields.svelte';
	import type { MinigameStatus } from '#lib/domain/minigame/minigame.ts';
	import {
		MINIGAMES,
		MINIGAME_KINDS,
		difficultyLabel,
		isMinigameKind,
		minigameErrorMessage,
		minigameName,
		paramSpecsFor,
		statusLabel,
		type MinigameKind
	} from '#lib/domain/minigame/registry.ts';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Badge,
		Button,
		EmptyState,
		Form,
		FormError,
		Modal,
		PageHeader,
		Panel,
		Select,
		Table
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Coming from the chat with a player opens the form straight away.
	// svelte-ignore state_referenced_locally
	let sending = $state(data.sendTo !== null);
	let kind = $state<MinigameKind>(MINIGAME_KINDS[0]);
	const specs = $derived(paramSpecsFor(kind));

	const errorFor = (action: string) =>
		form && 'error' in form && form.action === action ? minigameErrorMessage(form.error) : null;

	const badgeVariant = (status: MinigameStatus) =>
		status === 'success' ? 'solid' : status === 'failure' ? 'outline' : 'neutral';
</script>

<svelte:head><title>{m.minigames_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.minigames_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
	intro={m.minigames_intro()}
/>

<Panel title={m.minigames_list()}>
	{#snippet actions()}
		<Button onclick={() => (sending = true)} disabled={data.players.length === 0}>
			{m.minigames_send()}
		</Button>
	{/snippet}
	{#if data.players.length === 0}
		<EmptyState message={m.minigames_no_players()} />
	{:else if data.games.length === 0}
		<EmptyState message={m.minigames_none()} />
	{:else}
		<Table
			label={m.minigames_list()}
			columns={[
				{ label: m.minigames_col_player() },
				{ label: m.minigames_col_game() },
				{ label: m.minigames_col_difficulty() },
				{ label: m.minigames_col_status() },
				{ label: m.table_actions(), hidden: true }
			]}
		>
			{#each data.games as game (game.id)}
				{@const name = minigameName(game.kind)}
				<tr>
					<th scope="row">{game.playerName}</th>
					<td data-label={m.minigames_col_game()}>{name}</td>
					<td data-label={m.minigames_col_difficulty()}>
						{difficultyLabel(String(game.params.difficulty))}
					</td>
					<td data-label={m.minigames_col_status()}>
						<Badge variant={badgeVariant(game.status)}>{statusLabel(game.status)}</Badge>
						{#if game.score !== null}
							<span class="muted">{m.minigame_score({ score: game.score })}</span>
						{/if}
					</td>
					<td class="table__actions">
						{#if game.status === 'pending'}
							<div class="table__buttons">
								<Form action="?/cancel" bare>
									<input type="hidden" name="minigame_id" value={game.id} />
									<ConfirmButton
										formaction="?/cancel"
										message={m.minigames_cancel_confirm({ game: name, name: game.playerName })}
										confirmLabel={m.minigames_cancel()}
										aria-label={m.minigames_cancel_named({ game: name, name: game.playerName })}
									>
										{m.minigames_cancel()}
									</ConfirmButton>
								</Form>
							</div>
						{/if}
					</td>
				</tr>
			{/each}
		</Table>
	{/if}
	<FormError message={errorFor('cancel')} />
</Panel>

<Modal bind:open={sending} title={m.minigames_send()} closeLabel={m.modal_close()}>
	<Form action="?/send" onsuccess={() => (sending = false)}>
		{#snippet children({ pending })}
			<Select label={m.minigames_field_player()} name="player_id" required>
				{#each data.players as player (player.id)}
					<option value={player.id} selected={player.id === data.sendTo}>{player.name}</option>
				{/each}
			</Select>
			<Select
				label={m.minigames_field_kind()}
				name="kind"
				onchange={(event: Event) => {
					const value = (event.currentTarget as HTMLSelectElement).value;
					if (isMinigameKind(value)) kind = value;
				}}
			>
				{#each MINIGAME_KINDS as option (option)}
					<option value={option} selected={option === kind}>{MINIGAMES[option].name()}</option>
				{/each}
			</Select>
			<p class="muted">{MINIGAMES[kind].description()}</p>
			{#key kind}
				<ParamFields {specs} />
			{/key}
			<FormError message={errorFor('send')} />
			<Button type="submit" disabled={pending}>{m.minigames_send_submit()}</Button>
		{/snippet}
	</Form>
</Modal>
