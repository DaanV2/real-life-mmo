<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import type { MinigameStatus } from '#lib/domain/minigame/minigame.ts';
	import { minigameName, statusLabel } from '#lib/domain/minigame/registry.ts';
	import { createArrivalTracker } from '#lib/platform/feedback.ts';
	import { play } from '#lib/platform/sound.svelte.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { pop } from '#lib/ui/motion.ts';
	import { Button, Form } from '#lib/ui/index.ts';

	interface Notice {
		id: string;
		kind: string;
		status: MinigameStatus;
		score: number | null;
		playerName: string;
	}

	interface Props {
		role: 'gm' | 'player' | 'display';
		/** A player's waiting minigames, or the results the GM has not dismissed. */
		notices: Notice[];
	}

	let { role, notices }: Props = $props();

	// The game being played already fills the page; no need to point at it.
	const shown = $derived(
		notices.filter(
			(game) =>
				role === 'gm' || page.url.pathname !== resolve('/(app)/minigames/[id]', { id: game.id })
		)
	);

	const arrived = createArrivalTracker();
	$effect(() => {
		if (arrived(notices.map((game) => game.id))) play('minigame');
	});

	const dismissAction = `${resolve('/(app)/admin/minigames')}?/dismiss`;
</script>

<!-- Always rendered, so screen readers announce a notice when it appears. -->
<div
	class={['notices', shown.length > 0 && 'notices--shown']}
	role="status"
	aria-label={m.minigame_notices()}
>
	{#each shown as game (game.id)}
		<div class={['notice', game.status === 'failure' && 'notice--failed']} in:pop>
			<Icon name="minigame" size={24} />
			{#if role === 'player'}
				<span class="notice__text">
					{m.minigame_notice_new({ game: minigameName(game.kind) })}
				</span>
				<a class="notice__play" href={resolve('/(app)/minigames/[id]', { id: game.id })}>
					{m.minigame_notice_play()}
				</a>
			{:else}
				<span class="notice__text">
					{m.minigame_notice_result({
						name: game.playerName,
						game: minigameName(game.kind),
						status: statusLabel(game.status)
					})}
					{#if game.score !== null}
						<span class="muted">({m.minigame_score({ score: game.score })})</span>
					{/if}
				</span>
				<Form action={dismissAction} bare>
					<input type="hidden" name="minigame_id" value={game.id} />
					<Button
						type="submit"
						variant="secondary"
						aria-label={m.minigame_notice_dismiss_named({ name: game.playerName })}
					>
						{m.minigame_notice_dismiss()}
					</Button>
				</Form>
			{/if}
		</div>
	{/each}
</div>

<style>
	.notices {
		display: grid;
		gap: var(--space-2);
	}

	.notices--shown {
		margin-bottom: var(--space-4);
	}

	.notice {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-accent);
		border-radius: var(--radius-control);
		background: var(--color-surface);
		backdrop-filter: blur(var(--glass-blur));
		-webkit-backdrop-filter: blur(var(--glass-blur));
		box-shadow: var(--shadow-panel);
	}

	.notice--failed {
		border-color: var(--color-danger);
	}

	.notice :global(svg) {
		flex: none;
		color: var(--color-accent);
	}

	.notice__text {
		flex: 1 1 12rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.notice__play {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-5);
		border-radius: var(--radius-control);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-weight: 600;
		text-decoration: none;
	}
</style>
