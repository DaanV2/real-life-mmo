<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { templateErrorMessage } from '#lib/domain/template/errors.ts';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import { EmptyState, Form, FormError, PageHeader, Panel, Table } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (id: string) =>
		form && 'error' in form && form.templateId === id ? templateErrorMessage(form.error) : null;
</script>

<svelte:head><title>{m.tpl_title()} · {m.app_name()}</title></svelte:head>

<PageHeader
	title={m.tpl_title()}
	backHref={resolve('/(app)/admin')}
	backLabel={m.admin_back_to_admin()}
	intro={m.tpl_intro()}
/>

<Panel title={m.tpl_title()}>
	{#if data.templates.length === 0}
		<EmptyState message={m.tpl_none()} />
	{:else}
		<Table
			label={m.tpl_title()}
			columns={[
				{ label: m.tpl_col_name() },
				{ label: m.tpl_col_contents() },
				{ label: m.table_actions(), hidden: true }
			]}
		>
			{#each data.templates as template (template.id)}
				<tr>
					<th scope="row">{template.name}</th>
					<td>
						{m.tpl_summary({ attributes: template.attributes, resources: template.resources })}
						<FormError message={errorFor(template.id)} />
					</td>
					<td class="table__actions">
						<div class="table__buttons">
							<a
								href={resolve('/(app)/admin/templates/[id]', { id: template.id })}
								aria-label={m.tpl_edit_named({ name: template.name })}
							>
								{m.admin_edit()}
							</a>
							<Form action="?/delete" bare>
								<input type="hidden" name="template_id" value={template.id} />
								<ConfirmButton
									formaction="?/delete"
									message={m.tpl_delete_confirm({ name: template.name })}
									aria-label={m.tpl_delete_named({ name: template.name })}
								>
									{m.tpl_delete()}
								</ConfirmButton>
							</Form>
						</div>
					</td>
				</tr>
			{/each}
		</Table>
	{/if}
	<p class="new"><a href={resolve('/(app)/admin/templates/new')}>{m.tpl_new()}</a></p>
</Panel>

<style>
	.new {
		margin: var(--space-4) 0 0;
	}
</style>
