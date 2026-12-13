<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Badge,
		Button,
		EmptyState,
		Form,
		FormError,
		PageHeader,
		Panel,
		Table
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const error = $derived(
		form && 'error' in form && form.error === 'scene_missing' ? m.error_scene_missing() : null
	);
</script>

<svelte:head><title>{m.admin_scenes()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.admin_scenes()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back()}
/>

<Panel title={m.admin_scenes()}>
	{#snippet actions()}
		<a class="new" href={resolve('/(app)/admin/scenes/new')}>{m.scene_create()}</a>
	{/snippet}
	{#if data.scenes.length === 0}
		<EmptyState message={m.scene_list_empty()} />
	{:else}
		<Table
			label={m.admin_scenes()}
			columns={[
				{ label: m.scene_col_preview(), hidden: true },
				{ label: m.scene_col_scene() },
				{ label: m.scene_col_status() },
				{ label: m.table_actions(), hidden: true }
			]}
		>
			{#each data.scenes as scene (scene.id)}
				{@const live = scene.id === data.activeSceneId}
				<tr>
					<td class="thumb-cell">
						{#if scene.backgroundUrl}
							<img class="thumb" src={scene.backgroundUrl} alt="" loading="lazy" />
						{:else}
							<span class="thumb thumb--empty" aria-hidden="true"></span>
						{/if}
					</td>
					<th scope="row">
						{scene.title}
						{#if scene.description}<span class="muted description">{scene.description}</span>{/if}
					</th>
					<td data-label={m.scene_col_status()}>
						{#if live}
							<Badge>{m.scene_on_screen()}</Badge>
						{:else}
							<span class="muted">{m.scene_off_screen()}</span>
						{/if}
					</td>
					<td class="table__actions">
						<div class="table__buttons">
							<Form action="?/activate" bare>
								{#snippet children({ pending })}
									<input type="hidden" name="id" value={live ? '' : scene.id} />
									{#if live}
										<Button type="submit" variant="ghost" disabled={pending}>
											{m.scene_hide()}
										</Button>
									{:else}
										<Button
											type="submit"
											disabled={pending}
											aria-label={m.scene_show_named({ title: scene.title })}
										>
											{m.scene_show()}
										</Button>
									{/if}
								{/snippet}
							</Form>
							<a
								href={resolve('/(app)/admin/scenes/[id]', { id: scene.id })}
								aria-label={m.scene_edit_named({ title: scene.title })}
							>
								{m.admin_edit()}
							</a>
							<Form action="?/delete" bare>
								<input type="hidden" name="id" value={scene.id} />
								<ConfirmButton
									formaction="?/delete"
									message={m.scene_delete_confirm({ title: scene.title })}
									aria-label={m.scene_delete_named({ title: scene.title })}
								>
									{m.upload_delete()}
								</ConfirmButton>
							</Form>
						</div>
					</td>
				</tr>
			{/each}
		</Table>
	{/if}
	<FormError message={error} />
</Panel>

<style>
	.thumb-cell {
		width: 7rem;
	}

	.thumb {
		display: block;
		width: 6rem;
		aspect-ratio: 16 / 9;
		border-radius: var(--radius-control);
		object-fit: cover;
	}

	.thumb--empty {
		border: 1px dashed var(--color-border-strong);
	}

	.description {
		display: block;
		font-weight: 400;
		font-size: var(--text-sm);
	}
</style>
