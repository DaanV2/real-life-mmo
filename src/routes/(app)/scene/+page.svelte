<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel } from '#lib/ui/index.ts';
	import { pop } from '#lib/ui/motion.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.nav_scene()} · {m.app_name()}</title></svelte:head>

<h1 class="visually-hidden">{m.nav_scene()}</h1>

{#if data.scene}
	{#key data.scene.title + (data.scene.background ?? '')}
		<article class="scene" in:pop={{ duration: 400 }}>
			{#if data.scene.background}
				<img class="scene__image" src={data.scene.background} alt="" />
			{/if}
			<Panel variant="accent" class="scene__text">
				<h2 class="scene__title">{data.scene.title}</h2>
				{#if data.scene.description}
					<p class="scene__description">{data.scene.description}</p>
				{/if}
			</Panel>
		</article>
	{/key}
{:else}
	<Panel variant="inset">
		<p>{m.scene_none()}</p>
		{#if data.isGm}
			<a href={resolve('/(app)/admin/scenes')}>{m.scene_manage()}</a>
		{/if}
	</Panel>
{/if}

<style>
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.scene {
		display: grid;
		gap: var(--space-4);
	}

	.scene__image {
		display: block;
		width: 100%;
		max-height: 60vh;
		object-fit: cover;
		background: var(--color-surface-sunken);
	}

	.scene__title {
		margin: 0 0 var(--space-2);
		font-family: var(--font-display);
		font-size: var(--text-xl);
		color: var(--color-accent-strong);
	}

	.scene__description {
		margin: 0;
		white-space: pre-line;
	}
</style>
