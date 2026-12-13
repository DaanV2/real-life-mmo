<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import type { UploadCategory } from '#lib/domain/upload/upload-rules.ts';

	interface Props {
		category: UploadCategory;
		/** Endpoint and form field for one file: portraits are tied to the character sheet. */
		endpoint?: string;
		field?: string;
		/** Called after every file of a batch has been sent. */
		ondone?: () => void;
	}

	let { category, endpoint = '/api/upload', field = 'file', ondone }: Props = $props();

	interface Row {
		name: string;
		state: 'busy' | 'done' | 'error';
		message?: string;
	}

	let rows = $state<Row[]>([]);
	let dragging = $state(false);
	const inputId = $props.id();

	async function send(files: File[]) {
		rows = files.map((file) => ({ name: file.name, state: 'busy' }));
		// One request per file keeps each under the server's body limit and shows per-file results.
		for (const [i, file] of files.entries()) {
			const body = new FormData();
			body.append('category', category);
			body.append(field, file, file.name);
			try {
				const response = await fetch(endpoint, { method: 'POST', body });
				if (response.ok) {
					rows[i].state = 'done';
				} else {
					rows[i].state = 'error';
					rows[i].message =
						response.status === 413
							? m.upload_error_too_large()
							: response.status === 415
								? m.upload_error_type()
								: m.upload_error_failed();
				}
			} catch {
				rows[i].state = 'error';
				rows[i].message = m.upload_error_failed();
			}
		}
		await invalidateAll();
		ondone?.();
	}

	function pick(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const files = [...(target.files ?? [])];
		target.value = '';
		if (files.length) void send(files);
	}

	function drop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		const files = [...(event.dataTransfer?.files ?? [])];
		if (files.length) void send(files);
	}
</script>

<div
	class={['zone', dragging && 'zone--active']}
	role="group"
	aria-label={m.upload_zone_label()}
	ondragover={(event) => {
		event.preventDefault();
		dragging = true;
	}}
	ondragleave={() => (dragging = false)}
	ondrop={drop}
>
	<p class="zone__text">{m.upload_drop_hint()}</p>
	<input
		id={inputId}
		class="zone__input"
		type="file"
		accept="image/png,image/jpeg,image/webp,image/gif"
		multiple={field === 'file'}
		onchange={pick}
	/>
	<label class="zone__button" for={inputId}>{m.upload_choose()}</label>
</div>

{#if rows.length > 0}
	<ul class="rows" aria-live="polite">
		{#each rows as row, i (i)}
			<li class={['row', `row--${row.state}`]}>
				<span class="row__name">{row.name}</span>
				<span class="row__state">
					{row.state === 'busy'
						? m.upload_busy()
						: row.state === 'done'
							? m.upload_done()
							: row.message}
				</span>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.zone {
		display: grid;
		justify-items: center;
		gap: var(--space-3);
		padding: var(--space-5);
		border: 2px dashed var(--color-border-strong);
		background: var(--color-surface-sunken);
		text-align: center;
	}

	.zone--active {
		border-color: var(--color-accent);
		background: var(--color-glow);
	}

	.zone__text {
		margin: 0;
		color: var(--color-text-muted);
	}

	/* A real <input type=file> that is visually hidden; the label is the 44px tap target. */
	.zone__input {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.zone__button {
		display: inline-grid;
		place-items: center;
		min-height: var(--tap-target);
		padding: 0 var(--space-4);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-weight: 600;
		cursor: pointer;
	}

	.zone__input:focus-visible + .zone__button {
		outline: 3px solid var(--color-focus);
		outline-offset: 2px;
	}

	.rows {
		display: grid;
		gap: var(--space-1);
		margin: var(--space-3) 0 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}

	.row {
		display: flex;
		justify-content: space-between;
		gap: var(--space-3);
	}

	.row__name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.row--error .row__state {
		color: var(--color-danger);
	}

	.row--done .row__state {
		color: var(--color-accent);
	}
</style>
