<script lang="ts">
	import type { Ability } from '#lib/domain/character/character.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge, Panel } from '#lib/ui/index.ts';

	interface Props {
		abilities: Ability[];
	}

	let { abilities }: Props = $props();
</script>

<Panel title={m.wizard_step_abilities()}>
	<ul class="abilities">
		{#each abilities as ability, i (i)}
			<li>
				<strong>{ability.name}</strong>
				{#if ability.cost}<Badge variant="outline" class="tag">{ability.cost}</Badge>{/if}
				{#if ability.range}<Badge variant="outline" class="tag">{ability.range}</Badge>{/if}
				{#if ability.description}<p>{ability.description}</p>{/if}
			</li>
		{/each}
	</ul>
</Panel>

<style>
	.abilities {
		display: grid;
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.abilities :global(.tag) {
		margin-left: var(--space-2);
		vertical-align: 2px;
	}

	.abilities p {
		margin: var(--space-1) 0 0;
		color: var(--color-text-muted);
	}
</style>
