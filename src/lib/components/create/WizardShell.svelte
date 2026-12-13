<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel } from '#lib/ui/index.ts';

	interface Props {
		steps: readonly { id: string; title: () => string }[];
		/** Index of the current step. */
		step: number;
		children: Snippet;
	}

	let { steps, step, children }: Props = $props();
</script>

<main class="wizard">
	<p class="wizard__brand">{m.app_name()}</p>
	<Panel title={m.wizard_title()} variant="accent" class="wizard__panel">
		<ol class="steps" aria-label={m.wizard_progress()}>
			{#each steps as s, i (s.id)}
				<li
					class={[
						'steps__item',
						i === step && 'steps__item--current',
						i < step && 'steps__item--done'
					]}
					aria-current={i === step ? 'step' : undefined}
				>
					<span class="visually-hidden">{s.title()}</span>
				</li>
			{/each}
		</ol>
		<p class="steps__label">{m.wizard_step_of({ current: step + 1, total: steps.length })}</p>

		{@render children()}
	</Panel>
</main>

<style>
	.wizard {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: var(--space-4);
		min-height: 100dvh;
		padding: var(--space-5) var(--space-4);
	}

	.wizard__brand {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-lg);
		color: var(--color-text-muted);
	}

	.wizard :global(.wizard__panel) {
		width: min(100%, 560px);
	}

	.steps {
		display: flex;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.steps__item {
		flex: 1;
		height: 4px;
		border-radius: var(--radius-pill);
		background: var(--color-surface-sunken);
		transition: background 0.2s;
	}

	.steps__item--done {
		background: color-mix(in srgb, var(--color-accent) 45%, transparent);
	}

	.steps__item--current {
		background: var(--color-accent);
		box-shadow: 0 0 10px var(--color-glow);
	}

	.steps__label {
		margin: var(--space-2) 0 var(--space-3);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}
</style>
