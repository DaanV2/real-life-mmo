<script lang="ts">
	import { TV_PANELS, type TvPanel } from '#lib/domain/scene/tv-panels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge, Button, DividedList, Form, FormError, Panel } from '#lib/ui/index.ts';

	interface Props {
		campaignId: string;
		/** The panels the GM hid on the TV. */
		hidden: readonly TvPanel[];
		error: string | null;
	}

	let { campaignId, hidden, error }: Props = $props();

	const labels: Record<TvPanel, { name: () => string; hide: () => string; show: () => string }> = {
		scene: {
			name: m.admin_tv_panel_scene,
			hide: m.admin_tv_hide_scene,
			show: m.admin_tv_show_scene
		},
		party: {
			name: m.admin_tv_panel_party,
			hide: m.admin_tv_hide_party,
			show: m.admin_tv_show_party
		},
		qr: { name: m.admin_tv_panel_qr, hide: m.admin_tv_hide_qr, show: m.admin_tv_show_qr },
		initiative: {
			name: m.admin_tv_panel_initiative,
			hide: m.admin_tv_hide_initiative,
			show: m.admin_tv_show_initiative
		}
	};
</script>

<Panel title={m.admin_tv_title()}>
	<p class="muted">{m.admin_tv_hint()}</p>
	<DividedList>
		{#each TV_PANELS as panel (panel)}
			{@const isHidden = hidden.includes(panel)}
			<li>
				<div class="panel-row">
					<span class="panel-row__name">{labels[panel].name()}</span>
					<Badge variant={isHidden ? 'neutral' : 'solid'}>
						{isHidden ? m.admin_tv_hidden() : m.admin_tv_shown()}
					</Badge>
					<Form action="?/tvPanel" bare>
						{#snippet children({ pending })}
							<input type="hidden" name="campaign_id" value={campaignId} />
							<input type="hidden" name="panel" value={panel} />
							<input type="hidden" name="hidden" value={isHidden ? '0' : '1'} />
							<Button type="submit" variant="secondary" disabled={pending}>
								{isHidden ? labels[panel].show() : labels[panel].hide()}
							</Button>
						{/snippet}
					</Form>
				</div>
			</li>
		{/each}
	</DividedList>
	<FormError message={error} />
</Panel>

<style>
	.panel-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}

	.panel-row__name {
		flex: 1 1 8rem;
	}
</style>
