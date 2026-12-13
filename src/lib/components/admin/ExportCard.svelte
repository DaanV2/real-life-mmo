<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Checkbox, Panel, Select } from '#lib/ui/index.ts';

	interface Props {
		campaigns: Array<{ id: string; name: string }>;
		activeId: string | null;
	}

	let { campaigns, activeId }: Props = $props();
</script>

<Panel title={m.data_export_title()}>
	<!-- A plain GET: the answer is a file, so the client router must stay out of it. -->
	<form
		class="form"
		method="GET"
		action={resolve('/(app)/admin/data/export')}
		data-sveltekit-reload
	>
		<Select label={m.data_export_campaign()} name="campaign">
			{#each campaigns as campaign (campaign.id)}
				<option value={campaign.id} selected={campaign.id === activeId}>{campaign.name}</option>
			{/each}
		</Select>
		<div>
			<Checkbox label={m.data_export_characters()} name="characters" />
			<p class="muted">{m.data_export_characters_hint()}</p>
		</div>
		<div>
			<Checkbox label={m.data_export_images()} name="images" defaultChecked />
			<p class="muted">{m.data_export_images_hint()}</p>
		</div>
		<Button type="submit">{m.data_export_button()}</Button>
	</form>
</Panel>
