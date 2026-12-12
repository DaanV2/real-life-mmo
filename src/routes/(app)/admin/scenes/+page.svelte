<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { SCENE_DESCRIPTION_MAX, SCENE_TITLE_MAX } from '#lib/scene.ts';
	import { Button, Modal, Panel, closeOnSuccess } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Scene = PageProps['data']['scenes'][number];

	const errors: Record<string, () => string> = {
		scene_title: m.error_scene_title,
		scene_description: m.error_scene_description,
		scene_missing: m.error_scene_missing,
		no_campaign: m.error_scene_no_campaign
	};

	let open = $state(false);
	/** The scene being edited, or null while creating a new one. */
	let editing = $state<Scene | null>(null);

	function show(scene: Scene | null) {
		editing = scene;
		open = true;
	}

	/** Error text for a form action result, optionally limited to one scene. */
	function errorFor(action: string, id?: string): string | null {
		if (!form || !('error' in form) || form.action !== action) return null;
		if (id !== undefined && 'id' in form && form.id !== id) return null;
		return form.error ? (errors[form.error]?.() ?? null) : null;
	}

	const modalError = $derived(
		editing
			? (errorFor('update', editing.id) ?? errorFor('delete', editing.id))
			: errorFor('create')
	);
	const submit = closeOnSuccess(() => (open = false));
</script>

<svelte:head><title>{m.admin_scenes()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back()}</a></p>
<h1>{m.admin_scenes()}</h1>

<Panel title={m.scene_list_title()}>
	<div class="toolbar">
		<span></span>
		<Button onclick={() => show(null)}>{m.scene_create()}</Button>
	</div>

	{#if data.scenes.length === 0}
		<p class="muted">{m.scene_list_empty()}</p>
	{:else}
		<div class="table-wrap">
			<table class="table">
				<thead>
					<tr>
						<th scope="col"><span class="visually-hidden">{m.scene_field_background()}</span></th>
						<th scope="col">{m.scene_field_title()}</th>
						<th scope="col"><span class="visually-hidden">{m.items_col_actions()}</span></th>
					</tr>
				</thead>
				<tbody>
					{#each data.scenes as scene (scene.id)}
						{@const live = scene.id === data.activeSceneId}
						<tr aria-label={scene.title}>
							<td class="thumb">
								{#if scene.backgroundUrl}
									<img src={scene.backgroundUrl} alt="" loading="lazy" />
								{:else}
									<span class="thumb__none" aria-hidden="true"></span>
								{/if}
							</td>
							<td>
								<span class="table__name">
									<span>
										{scene.title}
										{#if live}<span class="badge">{m.scene_on_screen()}</span>{/if}
									</span>
									{#if scene.description}
										<span class="table__sub">{scene.description}</span>
									{/if}
								</span>
							</td>
							<td class="table__actions">
								<div class="actions">
									<form method="POST" action="?/activate" use:enhance>
										<input type="hidden" name="id" value={live ? '' : scene.id} />
										{#if live}
											<Button type="submit" variant="ghost">{m.scene_hide()}</Button>
										{:else}
											<Button type="submit" aria-label={m.scene_show_named({ title: scene.title })}>
												{m.scene_show()}
											</Button>
										{/if}
									</form>
									<Button
										variant="secondary"
										onclick={() => show(scene)}
										aria-label={m.scene_edit_named({ title: scene.title })}
									>
										{m.admin_edit()}
									</Button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	{#if errorFor('activate')}<p class="form-error" role="alert">{errorFor('activate')}</p>{/if}
</Panel>

<Modal bind:open title={editing ? m.scene_edit_named({ title: editing.title }) : m.scene_create()}>
	<form class="form" method="POST" action={editing ? '?/update' : '?/create'} use:enhance={submit}>
		{#if editing}<input type="hidden" name="id" value={editing.id} />{/if}
		<label>
			{m.scene_field_title()}
			<input
				name="title"
				required
				maxlength={SCENE_TITLE_MAX}
				defaultValue={editing?.title ?? ''}
			/>
		</label>
		<label>
			{m.scene_field_description()}
			<textarea
				name="description"
				rows="3"
				maxlength={SCENE_DESCRIPTION_MAX}
				defaultValue={editing?.description ?? ''}></textarea>
		</label>
		<label>
			{m.scene_field_background()}
			<select name="background">
				<option value="" selected={!editing?.background}>{m.scene_no_background()}</option>
				{#each data.backgrounds as file (file.name)}
					<option value={file.name} selected={file.name === editing?.background}>
						{file.name}
					</option>
				{/each}
			</select>
		</label>
		<p class="muted">
			{m.scene_background_hint()}
			<a href={resolve('/(app)/uploads')}>{m.nav_uploads()}</a>
		</p>
		{#if modalError}<p class="form-error" role="alert">{modalError}</p>{/if}
		<div class="actions">
			<Button type="submit">{editing ? m.admin_save() : m.scene_create_submit()}</Button>
			{#if editing}
				<Button
					type="submit"
					variant="danger"
					formaction="?/delete"
					aria-label={m.scene_delete_named({ title: editing.title })}
				>
					{m.upload_delete()}
				</Button>
			{/if}
		</div>
	</form>
</Modal>

<style>
	.thumb {
		width: 1%;
	}

	.thumb img,
	.thumb__none {
		display: block;
		width: 96px;
		aspect-ratio: 16 / 9;
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		object-fit: cover;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.badge {
		margin-left: var(--space-2);
		padding: 2px var(--space-3);
		border-radius: var(--radius-pill);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 600;
		vertical-align: middle;
	}

	@media (max-width: 639px) {
		.thumb img,
		.thumb__none {
			width: 64px;
		}
	}
</style>
