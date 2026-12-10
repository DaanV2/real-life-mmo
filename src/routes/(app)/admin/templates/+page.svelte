<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { templateErrorMessage } from '#lib/template-errors.ts';
	import { Button, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (id: string) =>
		form && 'error' in form && form.templateId === id ? templateErrorMessage(form.error) : null;
</script>

<svelte:head><title>{m.tpl_title()} · {m.app_name()}</title></svelte:head>

<p><a href={resolve('/(app)/admin')}>{m.admin_back_to_admin()}</a></p>
<h1>{m.tpl_title()}</h1>
<p class="intro">{m.tpl_intro()}</p>

<Panel title={m.tpl_title()}>
	{#if data.templates.length === 0}
		<p class="muted">{m.tpl_none()}</p>
	{:else}
		<ul class="list">
			{#each data.templates as template (template.id)}
				<li class="list__item">
					<div class="list__head">
						<strong>{template.name}</strong>
						<span class="muted">
							{m.tpl_summary({ attributes: template.attributes, resources: template.resources })}
						</span>
					</div>
					<div class="buttons">
						<a
							href={resolve('/(app)/admin/templates/[id]', { id: template.id })}
							aria-label={m.tpl_edit_named({ name: template.name })}
						>
							{m.admin_edit()}
						</a>
						<form method="POST" action="?/delete" use:enhance>
							<input type="hidden" name="template_id" value={template.id} />
							<Button
								type="submit"
								variant="danger"
								aria-label={m.tpl_delete_named({ name: template.name })}
							>
								{m.tpl_delete()}
							</Button>
						</form>
					</div>
					{#if errorFor(template.id)}
						<p class="form-error" role="alert">{errorFor(template.id)}</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	<p class="new"><a href={resolve('/(app)/admin/templates/new')}>{m.tpl_new()}</a></p>
</Panel>

<style>
	.intro,
	.muted {
		margin: 0;
		color: var(--color-text-muted);
	}

	.list {
		display: grid;
		gap: var(--space-4);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
	}

	.list__item {
		display: grid;
		gap: var(--space-2);
		padding-bottom: var(--space-4);
		border-bottom: 1px solid var(--color-border);
	}

	.list__head {
		display: grid;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-4);
	}

	.new {
		margin: 0;
	}
</style>
