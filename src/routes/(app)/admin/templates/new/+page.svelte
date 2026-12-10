<script lang="ts">
	import { resolve } from '$app/paths';
	import TemplateEditor from '#lib/components/TemplateEditor.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.tpl_new()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin/templates')}>{m.tpl_back()}</a></p>
<h1>{m.tpl_new()}</h1>

<TemplateEditor initial={data.initial} error={form?.error} />
