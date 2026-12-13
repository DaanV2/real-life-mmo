<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TableColumn } from './types';

	interface Props {
		/** Accessible name of the table. */
		label: string;
		columns: TableColumn[];
		/**
		 * The `<tr>`s: a `<th scope="row">` first, then `<td>`s. Narrow tables stack each row and
		 * print a cell's `data-label` before its value. `td.table__actions` holds the buttons,
		 * wrapped in `.table__buttons`.
		 */
		children: Snippet;
	}

	let { label, columns, children }: Props = $props();
</script>

<div class="table-wrap">
	<table class="table" aria-label={label}>
		<thead>
			<tr>
				{#each columns as column (column.label)}
					<th scope="col">
						<span class={[column.hidden && 'sr-only']}>{column.label}</span>
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>{@render children()}</tbody>
	</table>
</div>

<style>
	/* The table follows the width of its panel, not of the screen. */
	.table-wrap {
		container-type: inline-size;
	}

	.table {
		width: 100%;
		border-collapse: collapse;
	}

	.table :global(:is(th, td)) {
		padding: var(--space-2) var(--space-3) var(--space-2) 0;
		border-bottom: 1px solid var(--color-border);
		text-align: left;
		vertical-align: middle;
		overflow-wrap: anywhere;
	}

	.table thead th {
		color: var(--color-text-muted);
		font-family: var(--font-display);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.table :global(td.table__actions) {
		/* As narrow as the buttons allow. */
		width: 1%;
		padding-right: 0;
		white-space: nowrap;
		overflow-wrap: normal;
	}

	.table :global(.table__buttons) {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--space-3);
	}

	@container (max-width: 26rem) {
		.table thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		.table,
		.table tbody {
			display: block;
		}

		.table :global(tbody tr) {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			gap: var(--space-2);
			padding: var(--space-3) 0;
			border-bottom: 1px solid var(--color-border);
		}

		.table :global(tbody :is(th, td)) {
			display: block;
			width: auto;
			padding: 0;
			border: 0;
		}

		/* Full width again, so the buttons sit side by side. */
		.table :global(tbody td.table__actions) {
			width: auto;
		}

		.table :global(tbody td:empty) {
			display: none;
		}

		.table :global(td[data-label]:not(:empty))::before {
			content: attr(data-label) ': ';
			color: var(--color-text-muted);
			font-size: var(--text-sm);
		}

		.table :global(.table__buttons) {
			flex-wrap: wrap;
			justify-content: flex-start;
		}
	}
</style>
