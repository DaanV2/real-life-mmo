<script lang="ts">
	import { formatLogEntry } from '#lib/domain/combat/combat-log.ts';
	import { latestFight, type LogEntry } from '#lib/domain/combat/initiative.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { EmptyState, Panel } from '#lib/ui/index.ts';

	let { log }: { log: LogEntry[] } = $props();
</script>

<Panel title={m.combat_log()}>
	{#if log.length === 0}
		<EmptyState message={m.combat_log_empty()} />
	{:else}
		<ul class="log">
			{#each latestFight(log) as entry (entry.id)}
				<li>{formatLogEntry(entry.kind, entry.data)}</li>
			{/each}
		</ul>
	{/if}
</Panel>

<style>
	.log {
		display: grid;
		gap: var(--space-1);
		max-height: 18rem;
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}

	.log li {
		padding-bottom: var(--space-1);
		border-bottom: 1px solid var(--color-border);
		font-size: var(--text-sm);
	}
</style>
