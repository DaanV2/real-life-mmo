<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { maxUploadBytes } from '#lib/domain/upload/upload-rules.ts';
	import { TextInput } from '#lib/ui/index.ts';

	interface Props {
		label: string;
		accept: string;
		maxMb: number;
	}

	let { label, accept, maxMb }: Props = $props();

	let tooLarge = $state(false);

	// Refused here already: past the server's body limit the request fails without a useful answer.
	function check(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		tooLarge = (input.files?.[0]?.size ?? 0) > maxUploadBytes(maxMb);
		input.setCustomValidity(tooLarge ? m.error_data_too_large({ max: maxMb }) : '');
	}
</script>

<TextInput
	{label}
	type="file"
	name="file"
	{accept}
	required
	onchange={check}
	error={tooLarge ? m.error_data_too_large({ max: maxMb }) : null}
/>
