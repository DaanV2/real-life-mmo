<script lang="ts">
	import PortraitCapture from '#lib/components/PortraitCapture.svelte';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		/** URL of the saved portrait, if any. */
		portrait: string | null;
	}

	let { portrait = $bindable() }: Props = $props();
</script>

<p>{m.wizard_portrait_intro()}</p>
<PortraitCapture current={portrait} onsaved={(url: string) => (portrait = url)} />
