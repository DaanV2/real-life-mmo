<script lang="ts">
	import { resolve } from '$app/paths';
	import { SCENE_DESCRIPTION_MAX, SCENE_TITLE_MAX } from '#lib/domain/scene/scene.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Form, FormError, Panel, Select, TextArea, TextInput } from '#lib/ui/index.ts';
	import ScenePreview from './ScenePreview.svelte';

	type Input = Event & { currentTarget: HTMLInputElement };
	type Area = Event & { currentTarget: HTMLTextAreaElement };
	type Choice = Event & { currentTarget: HTMLSelectElement };

	interface Fields {
		title: string;
		description: string;
		background: string;
	}

	interface Props {
		/** Heading of the form panel. */
		panelTitle: string;
		backgrounds: { name: string; url: string }[];
		initial: Fields;
		/** The form action to save with: `create` or `update` (`<action>AndShow` also shows it on the TV). */
		action: 'create' | 'update';
		submitLabel: string;
		/** Label of the save-and-show button; null hides it (the scene is already on screen). */
		showLabel: string | null;
		error: string | null;
	}

	let { panelTitle, backgrounds, initial, action, submitLabel, showLabel, error }: Props = $props();

	// What was typed or picked so far; anything untouched still comes from `initial`.
	let edits = $state<Partial<Fields>>({});
	const title = $derived(edits.title ?? initial.title);
	const description = $derived(edits.description ?? initial.description);
	const background = $derived(edits.background ?? initial.background);
	const backgroundUrl = $derived(backgrounds.find((file) => file.name === background)?.url ?? null);

	const errors: Record<string, () => string> = {
		scene_title: m.error_scene_title,
		scene_description: m.error_scene_description,
		scene_missing: m.error_scene_missing,
		no_campaign: m.error_scene_no_campaign
	};
</script>

<div class="editor">
	<Panel title={panelTitle}>
		<Form action={`?/${action}`} reset={false}>
			{#snippet children({ pending })}
				<TextInput
					label={m.scene_field_title()}
					name="title"
					required
					maxlength={SCENE_TITLE_MAX}
					defaultValue={initial.title}
					oninput={(event: Input) => (edits.title = event.currentTarget.value)}
				/>
				<TextArea
					label={m.scene_field_description()}
					name="description"
					rows={4}
					maxlength={SCENE_DESCRIPTION_MAX}
					defaultValue={initial.description}
					oninput={(event: Area) => (edits.description = event.currentTarget.value)}
				/>
				<Select
					label={m.scene_field_background()}
					name="background"
					onchange={(event: Choice) => (edits.background = event.currentTarget.value)}
				>
					<option value="" selected={initial.background === ''}>{m.scene_no_background()}</option>
					{#each backgrounds as file (file.name)}
						<option value={file.name} selected={file.name === initial.background}>
							{file.name}
						</option>
					{/each}
				</Select>
				<p class="muted">
					{m.scene_background_hint()}
					<a href={resolve('/(app)/uploads')}>{m.nav_uploads()}</a>
				</p>
				<FormError message={error ? (errors[error]?.() ?? null) : null} />
				<div class="buttons">
					<Button type="submit" disabled={pending}>{submitLabel}</Button>
					{#if showLabel}
						<Button
							type="submit"
							variant="secondary"
							formaction={`?/${action}AndShow`}
							disabled={pending}
						>
							{showLabel}
						</Button>
					{/if}
				</div>
			{/snippet}
		</Form>
	</Panel>

	<Panel title={m.scene_preview()} variant="inset">
		<ScenePreview {title} {description} {backgroundUrl} />
	</Panel>
</div>

<style>
	.editor {
		display: grid;
		gap: var(--space-5);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}

	@media (min-width: 1024px) {
		.editor {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}
</style>
