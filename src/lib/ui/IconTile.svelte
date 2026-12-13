<script lang="ts">
	interface Props {
		/** Names the thing; its first letter stands in when there is no picture. Not read out. */
		name: string;
		/** Picture URL. */
		src?: string | null;
		/** Any CSS length. */
		size?: string;
		/** `contain` shows the whole picture; `cover` fills the circle and crops. */
		fit?: 'contain' | 'cover';
		class?: string;
	}

	let { name, src, size = '1.5rem', fit = 'contain', class: cls }: Props = $props();
</script>

{#if src}
	<img class={['tile', cls]} {src} alt="" style:--tile-size={size} style:object-fit={fit} />
{:else}
	<span class={['tile', 'tile--glyph', cls]} aria-hidden="true" style:--tile-size={size}>
		{name.charAt(0).toUpperCase()}
	</span>
{/if}

<style>
	.tile {
		flex: none;
		width: var(--tile-size);
		height: var(--tile-size);
		border-radius: 50%;
	}

	.tile--glyph {
		display: grid;
		place-items: center;
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		/* 60% of the tile. */
		font-size: calc(var(--tile-size) * 0.6);
		line-height: 1;
	}
</style>
