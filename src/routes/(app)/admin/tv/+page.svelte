<script lang="ts">
	import { resolve } from '$app/paths';
	import TvPanelsCard from '#lib/components/admin/TvPanelsCard.svelte';
	import { formErrorMessage } from '#lib/domain/auth/form-errors.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge, EmptyState, Form, FormError, PageHeader, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const panelError = $derived(
		form && 'error' in form && form.action === 'tvPanel' ? formErrorMessage(form.error) : null
	);
	const sceneError = $derived(
		form && 'error' in form && form.action === 'activate' ? m.error_scene_missing() : null
	);
</script>

<svelte:head><title>{m.tv_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.tv_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back()}
	intro={m.tv_intro()}
/>

<div class="tv">
	<Panel title={m.tv_live()} variant="inset" class="tv__live">
		{#snippet actions()}
			<a href={resolve('/display')}>{m.tv_open_display()}</a>
		{/snippet}
		<div class="live">
			<iframe class="live__frame" src={resolve('/display')} title={m.tv_live()} loading="lazy"
			></iframe>
		</div>
	</Panel>

	<Panel title={m.tv_scenes()}>
		{#snippet actions()}
			<a href={resolve('/(app)/admin/scenes')}>{m.tv_manage_scenes()}</a>
		{/snippet}
		{#if !data.campaignId}
			<EmptyState message={m.error_scene_no_campaign()} />
		{:else}
			<ul class="scenes">
				<li>
					<Form action="?/activate" bare>
						{#snippet children({ pending })}
							<input type="hidden" name="id" value="" />
							<button
								type="submit"
								class="scene"
								aria-pressed={data.activeSceneId === null}
								disabled={pending}
							>
								<span class="scene__thumb scene__thumb--empty" aria-hidden="true"></span>
								<span class="scene__title">{m.tv_no_scene()}</span>
								{#if data.activeSceneId === null}<Badge>{m.scene_on_screen()}</Badge>{/if}
							</button>
						{/snippet}
					</Form>
				</li>
				{#each data.scenes as scene (scene.id)}
					{@const live = scene.id === data.activeSceneId}
					<li>
						<Form action="?/activate" bare>
							{#snippet children({ pending })}
								<input type="hidden" name="id" value={scene.id} />
								<button
									type="submit"
									class="scene"
									aria-pressed={live}
									aria-label={m.scene_show_named({ title: scene.title })}
									disabled={pending}
								>
									{#if scene.backgroundUrl}
										<img class="scene__thumb" src={scene.backgroundUrl} alt="" loading="lazy" />
									{:else}
										<span class="scene__thumb scene__thumb--empty" aria-hidden="true"></span>
									{/if}
									<span class="scene__title">{scene.title}</span>
									{#if live}<Badge>{m.scene_on_screen()}</Badge>{/if}
								</button>
							{/snippet}
						</Form>
					</li>
				{/each}
			</ul>
			{#if data.scenes.length === 0}
				<EmptyState message={m.scene_list_empty()} />
			{/if}
		{/if}
		<FormError message={sceneError} />
	</Panel>

	{#if data.campaignId}
		<TvPanelsCard campaignId={data.campaignId} hidden={data.hiddenPanels} error={panelError} />
	{/if}
</div>

<style>
	.tv {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.tv {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}

		.tv :global(.tv__live) {
			grid-column: 1 / -1;
		}
	}

	.live {
		width: min(100%, 48rem);
		margin-inline: auto;
	}

	.live__frame {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
	}

	.scenes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.scene {
		display: grid;
		gap: var(--space-2);
		width: 100%;
		padding: var(--space-2);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-2);
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.scene[aria-pressed='true'] {
		border-color: var(--color-accent);
		box-shadow: 0 0 0 1px var(--color-accent);
	}

	.scene__thumb {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		border-radius: var(--radius-control);
		object-fit: cover;
	}

	.scene__thumb--empty {
		border: 1px dashed var(--color-border-strong);
	}

	.scene__title {
		font-family: var(--font-display);
		font-weight: 600;
		overflow-wrap: anywhere;
	}
</style>
