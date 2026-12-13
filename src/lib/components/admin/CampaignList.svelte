<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { Campaign } from '#lib/server/db/schema.ts';
	import { Badge, Button, Form, FormError, Panel } from '#lib/ui/index.ts';
	import AdminList from './AdminList.svelte';

	interface Props {
		campaigns: Campaign[];
		activeId: string | null;
		templateName: (id: string) => string;
		error: string | null;
	}

	let { campaigns, activeId, templateName, error }: Props = $props();
</script>

<Panel title={m.admin_campaigns()}>
	<AdminList>
		{#each campaigns as campaign (campaign.id)}
			<li class="campaigns__item">
				<span class="campaigns__name">{campaign.name}</span>
				<span class="campaigns__meta">{templateName(campaign.templateId)}</span>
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
			</li>
		{/each}
	</AdminList>
	<FormError message={error} />
</Panel>
