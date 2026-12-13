<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { edge, pop } from '#lib/ui/motion.ts';
	import { smoothSize } from '#lib/ui/smooth-size.ts';

	interface Props {
		/** The active scene, or null while the table waits for one. */
		scene: { title: string; description: string | null } | null;
		campaignName: string | null;
	}

	let { scene, campaignName }: Props = $props();
</script>

<header class="scene tv-plate" transition:edge|global={{ x: -6 }} use:smoothSize>
	{#if scene}
		{#key scene.title}
			<h1 class="scene__title" in:pop={{ duration: 500 }}>{scene.title}</h1>
		{/key}
		{#if scene.description}
			<p class="scene__description">{scene.description}</p>
		{/if}
	{:else}
		<h1 class="scene__title">{campaignName ?? m.app_name()}</h1>
		<p class="scene__description">{m.display_waiting()}</p>
	{/if}
</header>

<style>
	.scene {
		position: absolute;
		top: 2cqw;
		left: 2.5cqw;
		max-width: 36cqw;
		padding: 1.2cqw 1.8cqw;
	}

	.scene__title {
		margin: 0;
		font-size: 3cqw;
		line-height: 1.1;
		text-shadow: none;
	}

	.scene__description {
		display: -webkit-box;
		margin: 0.6cqw 0 0;
		overflow: hidden;
		font-size: 1.3cqw;
		line-height: 1.35;
		color: var(--color-text-muted);
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
</style>
