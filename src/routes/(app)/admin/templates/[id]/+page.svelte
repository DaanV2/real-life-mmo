<script lang="ts">
	import { resolve } from '$app/paths';
	import TemplateEditor from '#lib/components/TemplateEditor.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.tpl_edit()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin/templates')}>{m.tpl_back()}</a></p>
<h1>{m.tpl_edit_named({ name: data.initial.name })}</h1>
<p class="warn">{m.tpl_edit_warning()}</p>

<TemplateEditor initial={data.initial} error={form?.error} />

<style>
	.warn {
		color: var(--color-text-muted);
	}
</style>
