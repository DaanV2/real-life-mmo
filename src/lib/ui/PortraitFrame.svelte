<script lang="ts">
	interface Props {
		/** Portrait URL; without one the first letter of `name` is shown. */
		src?: string | null;
		name: string;
		/** CSS length of the square frame. */
		size?: string;
	}

	let { src = null, name, size = '96px' }: Props = $props();
</script>

<!-- A glowing glass frame with light corner brackets, so any photo reads as character art. -->
<span class="frame" style:--size={size}>
	{#if src}
		<img {src} alt="" />
	{:else}
		<span class="frame__glyph" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
	{/if}
</span>

<style>
	.frame {
		position: relative;
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--size);
		height: var(--size);
		padding: 3px;
		border-radius: var(--radius-panel);
		background: linear-gradient(
			140deg,
			var(--color-edge-light),
			var(--color-accent) 35%,
			var(--color-accent-dark) 70%,
			var(--color-edge-light)
		);
		box-shadow:
			0 0 0 1px var(--color-border-strong),
			0 0 22px -4px var(--color-glow);
	}

	.frame img,
	.frame__glyph {
		width: 100%;
		height: 100%;
		border-radius: calc(var(--radius-panel) - 3px);
		background: var(--color-surface-solid);
		object-fit: cover;
	}

	.frame__glyph {
		display: grid;
		place-items: center;
		font-family: var(--font-display);
		font-size: calc(var(--size) * 0.45);
		color: var(--color-accent);
	}

	/* Corner brackets, like a targeting frame. */
	.frame::before,
	.frame::after {
		content: '';
		position: absolute;
		width: 22%;
		height: 22%;
		border: 2px solid var(--color-accent-strong);
		pointer-events: none;
	}

	.frame::before {
		top: -4px;
		left: -4px;
		border-right: 0;
		border-bottom: 0;
		border-top-left-radius: calc(var(--radius-panel) + 2px);
	}

	.frame::after {
		right: -4px;
		bottom: -4px;
		border-top: 0;
		border-left: 0;
		border-bottom-right-radius: calc(var(--radius-panel) + 2px);
	}
</style>
