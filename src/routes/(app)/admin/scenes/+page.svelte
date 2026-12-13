<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { SCENE_DESCRIPTION_MAX, SCENE_TITLE_MAX } from '#lib/domain/scene/scene.ts';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import {
		Badge,
		Button,
		EmptyState,
		Form,
		FormError,
		PageHeader,
		Panel,
		Select,
		TextArea,
		TextInput
	} from '#lib/ui/index.ts';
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
	<Select label={m.scene_field_background()} name="background">
		<option value="" selected={selected === null}>{m.scene_no_background()}</option>
		{#each data.backgrounds as file (file.name)}
			<option value={file.name} selected={file.name === selected}>{file.name}</option>
		{/each}
	</Select>
{/snippet}

<svelte:head><title>{m.admin_scenes()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.admin_scenes()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back()}
/>

<div class="scenes">
	<Panel title={m.scene_create()}>
		<Form action="?/create">
			{#snippet children({ pending })}
				<TextInput
					label={m.scene_field_title()}
					name="title"
					required
					maxlength={SCENE_TITLE_MAX}
				/>
				<TextArea
					label={m.scene_field_description()}
					name="description"
					rows={3}
					maxlength={SCENE_DESCRIPTION_MAX}
				/>
				{@render backgroundSelect(null)}
				<p class="hint">
					{m.scene_background_hint()}
					<a href={resolve('/(app)/uploads')}>{m.nav_uploads()}</a>
				</p>
				<FormError message={errorFor('create')} />
				<Button type="submit" disabled={pending}>{m.scene_create_submit()}</Button>
			{/snippet}
		</Form>
	</Panel>

	{#each data.scenes as scene (scene.id)}
		{@const live = scene.id === data.activeSceneId}
		<Panel title={scene.title} variant={live ? 'accent' : 'default'}>
			{#snippet actions()}
				{#if live}
					<Badge>{m.scene_on_screen()}</Badge>
				{/if}
			{/snippet}
			{#if scene.backgroundUrl}
				<img class="preview" src={scene.backgroundUrl} alt="" loading="lazy" />
			{/if}
			<Form action="?/update">
				{#snippet children({ pending })}
					<input type="hidden" name="id" value={scene.id} />
					<TextInput
						label={m.scene_field_title()}
						name="title"
						required
						maxlength={SCENE_TITLE_MAX}
						defaultValue={scene.title}
					/>
					<TextArea
						label={m.scene_field_description()}
						name="description"
						rows={3}
						maxlength={SCENE_DESCRIPTION_MAX}
						defaultValue={scene.description}
					/>
					{@render backgroundSelect(scene.background)}
					<FormError message={errorFor('update', scene.id)} />
					<Button type="submit" variant="secondary" disabled={pending}>{m.admin_save()}</Button>
				{/snippet}
			</Form>
			<div class="row">
				{#if live}
					<Form action="?/activate" bare>
						{#snippet children({ pending })}
							<input type="hidden" name="id" value="" />
							<Button type="submit" variant="ghost" disabled={pending}>{m.scene_hide()}</Button>
						{/snippet}
					</Form>
				{:else}
					<Form action="?/activate" bare>
						{#snippet children({ pending })}
							<input type="hidden" name="id" value={scene.id} />
							<Button
								type="submit"
								disabled={pending}
								aria-label={m.scene_show_named({ title: scene.title })}
							>
								{m.scene_show()}
							</Button>
						{/snippet}
					</Form>
				{/if}
				<Form action="?/delete" bare>
					<input type="hidden" name="id" value={scene.id} />
					<ConfirmButton
						formaction="?/delete"
						variant="ghost"
						message={m.scene_delete_confirm({ title: scene.title })}
						aria-label={m.scene_delete_named({ title: scene.title })}
					>
						{m.upload_delete()}
					</ConfirmButton>
				</Form>
			</div>
		</Panel>
	{:else}
		<EmptyState message={m.scene_list_empty()} />
	{/each}
	<FormError message={errorFor('activate') ?? errorFor('delete')} />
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
</style>
