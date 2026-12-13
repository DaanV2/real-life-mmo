<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		title: string;
		description: string;
		/** The picked background, or null for none. */
		backgroundUrl: string | null;
	}

	let { title, description, backgroundUrl }: Props = $props();
</script>

<!-- A small 16:9 stand-in for the TV board; it follows the form as it is edited. -->
<div class="preview" role="img" aria-label={m.scene_preview()}>
	{#if backgroundUrl}
		<img class="preview__background" src={backgroundUrl} alt="" />
	{/if}
	<div class="preview__plate">
		<p class="preview__title">{title || m.scene_preview_untitled()}</p>
		{#if description}
			<p class="preview__description">{description}</p>
		{/if}
	</div>
</div>

<style>
	.preview {
		position: relative;
		container-type: inline-size;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background:
			radial-gradient(ellipse at 50% 120%, var(--color-glow), transparent 60%), var(--color-bg);
	}

	.preview__background {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.preview__plate {
		position: absolute;
		top: 4cqw;
		left: 4cqw;
		max-width: 60cqw;
		padding: 2cqw 3cqw;
		border: 1px solid var(--color-border-strong);
		border-radius: 2cqw;
		background: color-mix(in srgb, var(--color-surface-solid) 78%, transparent);
		backdrop-filter: blur(var(--glass-blur));
	}

	.preview__title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 5cqw;
		line-height: 1.1;
	}

	.preview__description {
		display: -webkit-box;
		margin: 1cqw 0 0;
		overflow: hidden;
		font-size: 2.4cqw;
		line-height: 1.35;
		color: var(--color-text-muted);
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
</style>
