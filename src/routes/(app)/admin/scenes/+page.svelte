<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { SCENE_DESCRIPTION_MAX, SCENE_TITLE_MAX } from '#lib/scene.ts';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errors: Record<string, () => string> = {
		scene_title: m.error_scene_title,
		scene_description: m.error_scene_description,
		scene_missing: m.error_scene_missing,
		no_campaign: m.error_scene_no_campaign
	};

	/** Error text for a form action result, optionally limited to one scene. */
	function errorFor(action: string, id?: string): string | null {
		if (!form || !('error' in form) || form.action !== action) return null;
		if (id !== undefined && 'id' in form && form.id !== id) return null;
		return form.error ? (errors[form.error]?.() ?? null) : null;
	}
</script>

{#snippet backgroundSelect(selected: string | null)}
	<label>
		{m.scene_field_background()}
		<select name="background">
			<option value="" selected={selected === null}>{m.scene_no_background()}</option>
			{#each data.backgrounds as file (file.name)}
				<option value={file.name} selected={file.name === selected}>{file.name}</option>
			{/each}
		</select>
	</label>
{/snippet}

<svelte:head><title>{m.admin_scenes()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back()}</a></p>
<h1>{m.admin_scenes()}</h1>

<div class="scenes">
	<Panel title={m.scene_create()}>
		<form class="form" method="POST" action="?/create" use:enhance>
			<label>
				{m.scene_field_title()}
				<input name="title" required maxlength={SCENE_TITLE_MAX} />
			</label>
			<label>
				{m.scene_field_description()}
				<textarea name="description" rows="3" maxlength={SCENE_DESCRIPTION_MAX}></textarea>
			</label>
			{@render backgroundSelect(null)}
			<p class="hint">
				{m.scene_background_hint()}
				<a href={resolve('/(app)/uploads')}>{m.nav_uploads()}</a>
			</p>
			{#if errorFor('create')}<p class="form-error" role="alert">{errorFor('create')}</p>{/if}
			<Button type="submit">{m.scene_create_submit()}</Button>
		</form>
	</Panel>

	{#each data.scenes as scene (scene.id)}
		{@const live = scene.id === data.activeSceneId}
		<Panel title={scene.title} variant={live ? 'accent' : 'default'}>
			{#snippet actions()}
				{#if live}
					<span class="badge">{m.scene_on_screen()}</span>
				{/if}
			{/snippet}
			{#if scene.backgroundUrl}
				<img class="preview" src={scene.backgroundUrl} alt="" loading="lazy" />
			{/if}
			<form class="form" method="POST" action="?/update" use:enhance>
				<input type="hidden" name="id" value={scene.id} />
				<label>
					{m.scene_field_title()}
					<input name="title" required maxlength={SCENE_TITLE_MAX} defaultValue={scene.title} />
				</label>
				<label>
					{m.scene_field_description()}
					<textarea
						name="description"
						rows="3"
						maxlength={SCENE_DESCRIPTION_MAX}
						defaultValue={scene.description}></textarea>
				</label>
				{@render backgroundSelect(scene.background)}
				{#if errorFor('update', scene.id)}
					<p class="form-error" role="alert">{errorFor('update', scene.id)}</p>
				{/if}
				<Button type="submit" variant="secondary">{m.admin_save()}</Button>
			</form>
			<div class="row">
				{#if live}
					<form method="POST" action="?/activate" use:enhance>
						<input type="hidden" name="id" value="" />
						<Button type="submit" variant="ghost">{m.scene_hide()}</Button>
					</form>
				{:else}
					<form method="POST" action="?/activate" use:enhance>
						<input type="hidden" name="id" value={scene.id} />
						<Button type="submit" aria-label={m.scene_show_named({ title: scene.title })}>
							{m.scene_show()}
						</Button>
					</form>
				{/if}
				<form method="POST" action="?/delete" use:enhance>
					<input type="hidden" name="id" value={scene.id} />
					<Button
						type="submit"
						variant="ghost"
						aria-label={m.scene_delete_named({ title: scene.title })}
					>
						{m.upload_delete()}
					</Button>
				</form>
			</div>
		</Panel>
	{:else}
		<p class="hint">{m.scene_list_empty()}</p>
	{/each}
	{#if errorFor('activate') || errorFor('delete')}
		<p class="form-error" role="alert">{errorFor('activate') ?? errorFor('delete')}</p>
	{/if}
</div>

<style>
	.scenes {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.scenes {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.preview {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		margin-bottom: var(--space-3);
		object-fit: cover;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		margin-top: var(--space-3);
	}

	.badge {
		padding: 2px var(--space-3);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 600;
	}
</style>
