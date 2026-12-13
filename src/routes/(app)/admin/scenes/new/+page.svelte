<script lang="ts">
	import { resolve } from '$app/paths';
	import SceneForm from '#lib/components/admin/SceneForm.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.scene_create()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.scene_create()}
	backHref={resolve('/(app)/admin/scenes')}
	backLabel={m.scene_back()}
/>

<SceneForm
	panelTitle={m.scene_create()}
	backgrounds={data.backgrounds}
	initial={{
		title: form?.title ?? '',
		description: form?.description ?? '',
		background: form?.background ?? ''
	}}
	action="create"
	submitLabel={m.scene_create_submit()}
	showLabel={m.scene_create_show()}
	error={form?.error ?? null}
/>
