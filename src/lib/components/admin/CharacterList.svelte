<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { EmptyState, Panel } from '#lib/ui/index.ts';
	import AdminList from './AdminList.svelte';

	interface Props {
		characters: {
			userId: string;
			name: string;
			completed: boolean;
			species: string;
			className: string;
			level: number;
		}[];
	}

	let { characters }: Props = $props();
</script>

<Panel title={m.admin_characters()}>
	{#if characters.length === 0}
		<EmptyState message={m.admin_no_characters()} />
	{:else}
		<AdminList>
			{#each characters as character (character.userId)}
				<li class="campaigns__item">
					<span class="campaigns__name">{character.name}</span>
					<span class="campaigns__meta">
						{character.completed
							? m.character_meta({
									species: character.species,
									className: character.className,
									level: character.level
								})
							: m.admin_character_unfinished()}
					</span>
					{#if character.completed}
						<a
							href={resolve('/(app)/admin/characters/[id]', { id: character.userId })}
							aria-label={m.admin_character_edit({ name: character.name })}
						>
							{m.admin_edit()}
						</a>
					{/if}
				</li>
			{/each}
		</AdminList>
	{/if}
</Panel>
