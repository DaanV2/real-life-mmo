<script lang="ts">
	interface Props {
		/** Nothing is rendered while this is empty. */
		message?: string | null;
		class?: string;
	}

	let { message, class: cls }: Props = $props();
</script>

{#if message}
	<p class={['form-error', cls]} role="alert">{message}</p>
{/if}
