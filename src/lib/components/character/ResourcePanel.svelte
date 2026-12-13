<script lang="ts">
	import ResourceMeter from '#lib/components/ResourceMeter.svelte';
	import type { Resource } from '#lib/domain/character/character.ts';
	import {
		formatModifier,
		proficiencyBonus,
		type RuleTemplate
	} from '#lib/domain/template/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel, PortraitFrame } from '#lib/ui/index.ts';

	interface Props {
		sheet: {
			name: string;
			portrait: string | null;
			species: string;
			className: string;
			level: number;
			resources: Record<string, Resource>;
		};
		template: RuleTemplate;
		class?: string;
	}

	let { sheet, template, class: cls }: Props = $props();

	const proficiency = $derived(proficiencyBonus(template.proficiency, sheet.level));
</script>

<!-- The top of the character sheet: portrait, identity and the resource meters. -->
<Panel variant="accent" class={cls}>
	<div class="hero">
		<PortraitFrame src={sheet.portrait} name={sheet.name} size="var(--portrait-size)" />
		<div>
			<h1>{sheet.name}</h1>
			<p class="hero__meta">
				{m.character_meta({
					species: sheet.species,
					className: sheet.className,
					level: sheet.level
				})}
			</p>
			{#if proficiency !== null}
				<p class="hero__meta">{m.wizard_proficiency({ bonus: formatModifier(proficiency) })}</p>
			{/if}
		</div>
	</div>
	<div class="resources">
		{#each template.resources as res (res.key)}
			<ResourceMeter
				resource={res}
				value={sheet.resources[res.key] ?? { current: 0, max: 0 }}
				cue={res.key === template.resources[0].key}
			/>
		{/each}
	</div>
</Panel>

<style>
	.hero {
		display: flex;
		gap: var(--space-4);
		align-items: center;
		margin-bottom: var(--space-4);
	}

	.hero > div:last-child {
		min-width: 0;
	}

	.hero h1 {
		margin: 0;
		font-size: clamp(var(--text-xl), 7vw, var(--text-2xl));
		overflow-wrap: anywhere;
	}

	.hero {
		--portrait-size: 96px;
	}

	@media (min-width: 768px) {
		.hero {
			--portrait-size: 128px;
		}
	}

	.hero__meta {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}

	.resources {
		display: grid;
		gap: var(--space-3);
	}
</style>
