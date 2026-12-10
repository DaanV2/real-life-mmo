<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		legend: string;
		/** Uploaded icons to choose from. */
		icons: Array<{ name: string; url: string }>;
		/** File name of the current icon, or null for none. */
		selected?: string | null;
		name?: string;
	}

	let { legend, icons, selected = null, name = 'icon' }: Props = $props();
</script>

<fieldset class="picker">
	<legend>{legend}</legend>
	<div class="options">
		<label class="option option--none">
			<input type="radio" {name} value="" defaultChecked={!selected} />
			<span>{m.items_icon_none()}</span>
		</label>
		{#each icons as icon (icon.name)}
			<label class="option">
				<input type="radio" {name} value={icon.name} defaultChecked={icon.name === selected} />
				<img src={icon.url} alt="" />
				<span class="sr-only">{icon.name}</span>
			</label>
		{/each}
	</div>
	{#if icons.length === 0}<p class="hint">{m.items_icon_hint()}</p>{/if}
</fieldset>

<style>
	.picker {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0;
		margin-bottom: var(--space-2);
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.option {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-width: var(--tap-target);
		min-height: var(--tap-target);
		padding: 0 var(--space-2);
		background: var(--color-surface-sunken);
		box-shadow: 0 0 0 1px var(--color-border);
		cursor: pointer;
	}

	/* The radio itself is hidden; the tile shows its state. */
	.option input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}

	.option:has(input:checked) {
		box-shadow: 0 0 0 2px var(--color-accent);
	}

	.option:has(input:focus-visible) {
		outline: 2px solid var(--color-accent-strong);
		outline-offset: 2px;
	}

	.option img {
		width: 32px;
		height: 32px;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.hint {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
