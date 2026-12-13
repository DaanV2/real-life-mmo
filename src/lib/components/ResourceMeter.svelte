<script lang="ts">
	import type { Resource } from '#lib/domain/character/character.ts';
	import { localize, type ResourceDef } from '#lib/domain/template/index.ts';
	import { Bar, Pips } from '#lib/ui/index.ts';

	interface Props {
		resource: ResourceDef;
		value: Resource;
		/** Passed to Bar: also play the damage/heal sound when the value changes. */
		cue?: boolean;
	}

	let { resource, value, cue = false }: Props = $props();
</script>

{#if resource.display === 'bar'}
	<Bar
		label={localize(resource.label)}
		value={value.current}
		max={value.max}
		color={resource.color}
		{cue}
	/>
{:else}
	<Pips
		label={localize(resource.label)}
		value={value.current}
		max={value.max}
		color={resource.color}
	/>
{/if}
