<script lang="ts">
	import { enhance } from '$app/forms';
	import UploadDropzone from '#lib/components/UploadDropzone.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { UploadCategory } from '#lib/upload-rules.ts';
	import { Button, Panel } from '#lib/ui/index.ts';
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

<h1>{m.nav_uploads()}</h1>
<p class="hint">{m.upload_limit({ mb: data.maxMb })}</p>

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
					<p class="empty">{m.upload_empty()}</p>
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
									<form class="tile__assign" method="POST" action="?/assignIcon" use:enhance>
										<input type="hidden" name="file" value={file.name} />
										<select name="effect_id" aria-label={m.upload_assign_label()}>
											{#each data.effects as effect (effect.id)}
												<option value={effect.id}>{effect.name}</option>
											{/each}
										</select>
										<Button type="submit" variant="secondary">{m.upload_assign()}</Button>
									</form>
								{/if}
								<form method="POST" action="?/delete" use:enhance>
									<input type="hidden" name="category" value={group.category} />
									<input type="hidden" name="file" value={file.name} />
									<Button
										type="submit"
										variant="ghost"
										aria-label={m.upload_delete_file({ name: file.name })}
									>
										{m.upload_delete()}
									</Button>
								</form>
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
	}

	.hint,
	.empty {
		margin: 0 0 var(--space-3);
		color: var(--color-text-muted);
		font-size: var(--text-sm);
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

	.tile__assign {
		display: grid;
		gap: var(--space-1);
	}

	.tile__assign select {
		min-height: var(--tap-target);
		min-width: 0;
	}
</style>
