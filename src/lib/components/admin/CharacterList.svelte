<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { EmptyState, Panel, Table } from '#lib/ui/index.ts';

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
		<Table
			label={m.admin_characters()}
			columns={[
				{ label: m.admin_col_character() },
				{ label: m.admin_col_details() },
				{ label: m.table_actions(), hidden: true }
			]}
		>
			{#each characters as character (character.userId)}
				<tr>
					<th scope="row">{character.name}</th>
					<td>
						{character.completed
							? m.character_meta({
									species: character.species,
									className: character.className,
									level: character.level
								})
							: m.admin_character_unfinished()}
					</td>
					<td class="table__actions">
						{#if character.completed}
							<div class="table__buttons">
								<a
									href={resolve('/(app)/admin/characters/[id]', { id: character.userId })}
									aria-label={m.admin_character_edit({ name: character.name })}
								>
									{m.admin_edit()}
								</a>
							</div>
						{/if}
					</td>
				</tr>
			{/each}
		</Table>
	{/if}
</Panel>
