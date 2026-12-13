<script lang="ts">
	import { untrack } from 'svelte';
	import InitiativePanel from '#lib/components/display/InitiativePanel.svelte';
	import JoinCard from '#lib/components/display/JoinCard.svelte';
	import PartyCard from '#lib/components/display/PartyCard.svelte';
	import SceneHeader from '#lib/components/display/SceneHeader.svelte';
	import LiveUpdates from '#lib/components/LiveUpdates.svelte';
	import SoundToggle from '#lib/components/SoundToggle.svelte';
	import { partyFlashes, type Flash } from '#lib/platform/display.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { edge } from '#lib/ui/motion.ts';
	import { watchTurn } from '#lib/platform/turn-cue.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Damage/heal flashes: compare the party's first resource (HP) with the previous snapshot.
	let flashes = $state<Record<string, Flash>>({});
	let snapshot: Record<string, number> = {};
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		const key = data.template?.resources[0]?.key;
		const current: Record<string, number> = {};
		for (const member of data.party) {
			const value = key ? member.resources[key]?.current : undefined;
			if (value !== undefined) current[member.userId] = value;
		}
		const changed = partyFlashes(
			untrack(() => snapshot),
			current
		);
		snapshot = current;
		if (Object.keys(changed).length === 0) return;
		flashes = { ...untrack(() => flashes), ...changed };
		clearTimeout(timer);
		timer = setTimeout(() => (flashes = {}), 1400);
	});

	$effect(() => () => clearTimeout(timer));

	const turn = watchTurn(() => data.combat?.activeCombatantId ?? null);
</script>

<svelte:head><title>{m.nav_display()} · {m.app_name()}</title></svelte:head>

<LiveUpdates />

<!-- Full-screen 16:9 TV board (no navigation). Everything is sized in cqw, so it scales with the screen. -->
<main class="display">
	<div class="stage">
		{#if data.scene?.background}
			<img class="stage__background" src={data.scene.background} alt="" />
		{/if}
		<div class="stage__shade"></div>
		<div class="stage__sound"><SoundToggle compact /></div>

		{#if !data.hidden.includes('scene')}
			<SceneHeader scene={data.scene} campaignName={data.campaignName} />
		{/if}

		<aside class="right">
			{#if data.join}
				<JoinCard join={data.join} />
			{/if}

			{#if data.combat?.active && !data.hidden.includes('initiative')}
				<InitiativePanel combat={data.combat} arrived={turn.arrived} />
			{/if}
		</aside>

		{#if data.template && data.party.length > 0 && !data.hidden.includes('party')}
			{@const template = data.template}
			<ul
				class={['party', data.party.length > 3 && 'party--two']}
				aria-label={m.display_party()}
				transition:edge={{ x: -6 }}
			>
				{#each data.party as member (member.userId)}
					<PartyCard {member} resources={template.resources} flash={flashes[member.userId]} />
				{/each}
			</ul>
		{/if}
	</div>
</main>

<style>
	/* The glass plates on the TV board all share one look. */
	:global(.tv-plate) {
		border: 1px solid var(--color-border-strong);
		border-radius: 1.2cqw;
		background: color-mix(in srgb, var(--color-surface-solid) 78%, transparent);
		backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		-webkit-backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		box-shadow: 0 1cqw 3cqw -1cqw rgb(0 6 20 / 0.7);
	}

	.display {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: var(--color-surface-sunken);
		overflow: hidden;
	}

	/* Everything inside scales with the stage width, so the board keeps its proportions on any TV. */
	.stage {
		position: relative;
		container-type: inline-size;
		width: min(100vw, calc(100vh * 16 / 9));
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background:
			radial-gradient(ellipse at 50% 120%, var(--color-glow), transparent 60%), var(--color-bg);
	}

	/* Per-device sound switch: tucked into the corner, fully visible on hover or focus. */
	.stage__sound {
		position: absolute;
		right: 0.8cqw;
		bottom: 0.4cqw;
		z-index: 5;
		opacity: 0.55;
	}

	.stage__sound:hover,
	.stage__sound:focus-within {
		opacity: 1;
	}

	.stage__background {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* A soft vignette so the glass plates read on any picture, without hiding the scene. */
	.stage__shade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(to right, rgb(0 6 20 / 0.55), transparent 55%),
			linear-gradient(to bottom, rgb(0 6 20 / 0.35), transparent 30%);
	}

	/* Right column: join QR on top (it must stay big enough to scan), turn tracker below. */
	.right {
		position: absolute;
		top: 2cqw;
		right: 2.5cqw;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: end;
		gap: 1cqw;
		width: 17cqw;
	}

	/* Party frames, MMO style: a stack down the left edge (two columns for bigger parties). */
	.party {
		position: absolute;
		top: 12cqw;
		bottom: 2.5cqw;
		left: 2.5cqw;
		display: grid;
		grid-auto-rows: minmax(0, auto);
		align-content: end;
		gap: 0.7cqw;
		width: 27cqw;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.party--two {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		width: 50cqw;
	}
</style>
