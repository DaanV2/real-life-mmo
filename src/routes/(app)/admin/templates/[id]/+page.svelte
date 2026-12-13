<script lang="ts">
	import { resolve } from '$app/paths';
	import TemplateEditor from '#lib/components/TemplateEditor.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.tpl_edit()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.tpl_edit_named({ name: data.initial.name })}
	backHref={resolve('/(app)/admin/templates')}
	backLabel={m.tpl_back()}
	intro={m.tpl_edit_warning()}
/>

<TemplateEditor initial={data.initial} error={form?.error} />
