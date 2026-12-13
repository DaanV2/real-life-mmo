<script lang="ts">
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import UploadDropzone from '#lib/components/UploadDropzone.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { UploadCategory } from '#lib/domain/upload/upload-rules.ts';
	import { Button, EmptyState, Form, PageHeader, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const titles: Record<UploadCategory, () => string> = {
		portraits: m.upload_category_portraits,
		backgrounds: m.upload_category_backgrounds,
		'item-icons': m.upload_category_item_icons,
		'status-icons': m.upload_category_status_icons
	};
</script>

<svelte:head><title>{m.nav_uploads()} · {m.app_name()}</title></svelte:head>

<PageHeader title={m.nav_uploads()} intro={m.upload_limit({ mb: data.maxMb })} />

<div class="uploads">
	{#if data.role === 'player'}
		<Panel title={titles.portraits()}>
			{#if data.portrait}
				<img
					class="portrait"
					src={data.portrait}
					alt={m.upload_portrait_alt()}
					width="128"
					height="128"
				/>
			{/if}
			<UploadDropzone category="portraits" endpoint="/api/portrait" field="portrait" />
		</Panel>
	{:else}
		{#each data.groups as group (group.category)}
			<Panel title={titles[group.category]()}>
				<UploadDropzone category={group.category} />

				{#if group.files.length === 0}
					<EmptyState message={m.upload_empty()} />
				{:else}
					<ul class="gallery">
						{#each group.files as file (file.name)}
							<li class="tile">
								<img
									class={['tile__image', group.category !== 'backgrounds' && 'tile__image--icon']}
									src={file.url}
									alt=""
									loading="lazy"
								/>
								{#if group.category === 'status-icons' && data.effects.length > 0}
									<Form action="?/assignIcon" bare class="tile__assign">
										<input type="hidden" name="file" value={file.name} />
										<select name="effect_id" aria-label={m.upload_assign_label()}>
											{#each data.effects as effect (effect.id)}
												<option value={effect.id}>{effect.name}</option>
											{/each}
										</select>
										<Button type="submit" variant="secondary">{m.upload_assign()}</Button>
									</Form>
								{/if}
								<Form action="?/delete" bare>
									<input type="hidden" name="category" value={group.category} />
									<input type="hidden" name="file" value={file.name} />
									<ConfirmButton
										message={m.upload_delete_confirm()}
										formaction="?/delete"
										variant="ghost"
										aria-label={m.upload_delete_file({ name: file.name })}
									>
										{m.upload_delete()}
									</ConfirmButton>
								</Form>
							</li>
						{/each}
					</ul>
				{/if}
			</Panel>
		{/each}
	{/if}
</div>

<style>
	.uploads {
		display: grid;
		gap: var(--space-5);
		margin-top: var(--space-3);
	}

	.portrait {
		display: block;
		margin-bottom: var(--space-3);
		object-fit: cover;
	}

	.gallery {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
		gap: var(--space-3);
		margin: var(--space-4) 0 0;
		padding: 0;
		list-style: none;
	}

	.tile {
		display: grid;
		align-content: start;
		gap: var(--space-2);
		min-width: 0;
	}

	.tile__image {
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		background: var(--color-surface-sunken);
	}

	.tile__image--icon {
		aspect-ratio: 1;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.tile :global(.tile__assign) {
		display: grid;
		gap: var(--space-1);
	}

	:global(.tile__assign select) {
		min-height: var(--tap-target);
		min-width: 0;
	}
</style>
