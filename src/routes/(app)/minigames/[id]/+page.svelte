<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import MinigameStage from '#lib/components/minigames/MinigameStage.svelte';
	import type { MinigameResult } from '#lib/domain/minigame/minigame.ts';
	import {
		minigameErrorMessage,
		minigameName,
		type MinigameKind
	} from '#lib/domain/minigame/registry.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { pop } from '#lib/ui/motion.ts';
	import { Form, FormError, PageHeader, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const formId = $props.id();
	let result = $state<MinigameResult | null>(null);

	// The game reported its result: post it with the hidden form below.
	async function save(outcome: MinigameResult) {
		result = outcome;
		await tick();
		(document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit();
	}

	const game = $derived(data.game);
</script>

<svelte:head><title>{minigameName(game.kind)} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={minigameName(game.kind)}
	backHref={resolve('/(app)/character')}
	backLabel={m.minigame_back()}
/>

{#if game.status === 'pending'}
	{#if result === null}
		<MinigameStage
			kind={game.kind as MinigameKind}
			params={game.params}
			seed={game.seed}
			onfinish={save}
		/>
	{:else}
		<Panel>
			<p role="status">{m.minigame_saving()}</p>
		</Panel>
	{/if}
	<Form id={formId} action="?/finish" bare hidden>
		<input type="hidden" name="outcome" value={result?.outcome ?? ''} />
		<input type="hidden" name="score" value={result?.score ?? ''} />
	</Form>
	<FormError message={minigameErrorMessage(form?.error)} />
{:else}
	<Panel>
		<div class={['result', `result--${game.status}`]} in:pop>
			{#if game.status === 'cancelled'}
				<p>{m.minigame_result_cancelled()}</p>
			{:else}
				<p class="result__title">
					{game.status === 'success' ? m.minigame_result_success() : m.minigame_result_failure()}
				</p>
				{#if game.score !== null}
					<p>{m.minigame_score({ score: game.score })}</p>
				{/if}
				<p class="muted">{m.minigame_result_note()}</p>
			{/if}
		</div>
	</Panel>
{/if}

<style>
	.result {
		display: grid;
		gap: var(--space-2);
		text-align: center;
	}

	.result p {
		margin: 0;
	}

	.result__title {
		font-family: var(--font-display);
		font-size: var(--text-xl);
		color: var(--color-accent);
	}

	.result--failure .result__title {
		color: var(--color-danger);
	}
</style>
