<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { initSound, setSoundEnabled, sound } from '#lib/platform/sound.svelte.ts';
	import Icon from './Icon.svelte';

	interface Props {
		/** Icon-only look for the TV board. */
		compact?: boolean;
	}

	let { compact = false }: Props = $props();

	onMount(initSound);

	const label = $derived(sound.enabled ? m.sound_on() : m.sound_off());
</script>

<button
	type="button"
	class={['sound', compact && 'sound--compact']}
	aria-label={compact ? label : undefined}
	onclick={() => setSoundEnabled(!sound.enabled)}
>
	<Icon name={sound.enabled ? 'sound' : 'mute'} size={20} />
	{#if !compact}<span>{label}</span>{/if}
</button>

<style>
	.sound {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border: 0;
		border-radius: var(--radius-control);
		background: transparent;
		color: var(--color-text-muted);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.sound--compact {
		justify-content: center;
		min-width: var(--tap-target);
		background: var(--color-surface-solid);
		box-shadow: 0 0 0 2px var(--color-border-strong);
		border-radius: 0;
	}

	@media (hover: hover) {
		.sound:hover {
			background: var(--color-surface-sunken);
			color: var(--color-text);
		}
	}
</style>
