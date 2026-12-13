<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'class'> {
		label: string;
		class?: string;
	}

	let { label, class: cls, ...rest }: Props = $props();
</script>

<label class={['checkbox', cls]}>
	<input type="checkbox" {...rest} />
	{label}
</label>

<style>
	.checkbox {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
	}

	.checkbox input {
		flex: none;
		width: 20px;
		height: 20px;
		min-height: 0;
	}
</style>
