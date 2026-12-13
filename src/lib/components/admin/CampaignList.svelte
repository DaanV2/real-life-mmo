<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { Campaign } from '#lib/server/db/schema.ts';
	import { Badge, Button, Form, FormError, Panel, Table } from '#lib/ui/index.ts';

	interface Props {
		campaigns: Campaign[];
		activeId: string | null;
		templateName: (id: string) => string;
		error: string | null;
	}

	let { campaigns, activeId, templateName, error }: Props = $props();
</script>

<Panel title={m.admin_campaigns()}>
	<Table
		label={m.admin_campaigns()}
		columns={[
			{ label: m.admin_col_campaign() },
			{ label: m.admin_col_rules() },
			{ label: m.admin_col_status(), hidden: true }
		]}
	>
		{#each campaigns as campaign (campaign.id)}
			<tr>
				<th scope="row">{campaign.name}</th>
				<td data-label={m.admin_col_rules()}>{templateName(campaign.templateId)}</td>
				<td class="table__actions">
					<div class="table__buttons">
						{#if campaign.id === activeId}
							<Badge>{m.admin_active_badge()}</Badge>
						{:else}
							<Form action="?/activate" bare>
								{#snippet children({ pending })}
									<input type="hidden" name="campaign_id" value={campaign.id} />
									<Button
										type="submit"
										variant="ghost"
										disabled={pending}
										aria-label={m.admin_activate_campaign({ name: campaign.name })}
									>
										{m.admin_activate()}
									</Button>
								{/snippet}
							</Form>
						{/if}
					</div>
				</td>
			</tr>
		{/each}
	</Table>
	<FormError message={error} />
</Panel>
