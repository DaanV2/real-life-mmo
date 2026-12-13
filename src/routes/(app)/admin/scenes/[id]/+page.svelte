<script lang="ts">
	import { resolve } from '$app/paths';
	import SceneForm from '#lib/components/admin/SceneForm.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.scene_edit_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.scene_edit_title()}
	backHref={resolve('/(app)/admin/scenes')}
	backLabel={m.scene_back()}
/>

<SceneForm
	panelTitle={data.scene.title}
	backgrounds={data.backgrounds}
	initial={{
		title: form?.title ?? data.scene.title,
		description: form?.description ?? data.scene.description,
		background: form?.background ?? data.scene.background
	}}
	action="update"
	submitLabel={m.admin_save()}
	showLabel={data.live ? null : m.scene_save_show()}
	error={form?.error ?? null}
/>
