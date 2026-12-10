<script lang="ts">
	import { untrack } from 'svelte';
	import LiveUpdates from '#lib/components/LiveUpdates.svelte';
	import SoundToggle from '#lib/components/SoundToggle.svelte';
	import { partyFlashes, type Flash } from '#lib/display.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/templates/index.ts';
	import { watchTurn } from '#lib/turn-cue.svelte.ts';
	import { Bar, Pips } from '#lib/ui/index.ts';
	import { pop } from '#lib/ui/motion.ts';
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

<!-- Full-screen 16:9 TV board (no navigation). -->
<main class="display">
	<div class="stage">
		{#if data.scene?.background}
			<img class="stage__background" src={data.scene.background} alt="" />
		{/if}
		<div class="stage__shade"></div>
		<div class="stage__sound"><SoundToggle compact /></div>

		<header class="scene">
			{#if data.scene}
				{#key data.scene.title}
					<h1 class="scene__title" in:pop={{ duration: 500 }}>{data.scene.title}</h1>
				{/key}
				{#if data.scene.description}
					<p class="scene__description">{data.scene.description}</p>
				{/if}
			{:else}
				<h1 class="scene__title">{data.campaignName ?? m.app_name()}</h1>
				<p class="scene__description">{m.display_waiting()}</p>
			{/if}
			{#if data.join}
				<aside class="join" aria-label={m.display_join_title()}>
					<svg
						class="join__qr"
						viewBox="0 0 {data.join.svg.size} {data.join.svg.size}"
						shape-rendering="crispEdges"
						role="img"
						aria-label={m.display_join_qr_label({ url: data.join.url })}
					>
						<rect width={data.join.svg.size} height={data.join.svg.size} fill="#fff" />
						<path d={data.join.svg.path} fill="#000" />
					</svg>
					<p class="join__title">{m.display_join_title()}</p>
					<p class="join__code">{data.join.code}</p>
				</aside>
			{/if}
		</header>

		{#if data.combat?.active}
			{@const combat = data.combat}
			<section class="initiative" aria-label={m.display_initiative()}>
				<span class="initiative__round">{m.display_round({ round: combat.round })}</span>
				{#if combat.mode === 'spotlight'}
					<span class="initiative__fear">{m.display_fear({ fear: combat.fear })}</span>
				{/if}
				<ol class="initiative__order">
					{#each combat.combatants as c (c.id)}
						{@const active = c.id === combat.activeCombatantId}
						<li
							class={['turn', active && 'turn--active', turn.arrived === c.id && 'turn--arrived']}
							aria-current={active ? 'true' : undefined}
						>
							<span class="turn__name">{c.name}</span>
							{#if combat.mode === 'ordered'}<span class="turn__value">{c.initiative}</span>{/if}
							{#if active && combat.mode === 'spotlight'}
								<span class="turn__value">{m.display_spotlight()}</span>
							{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if data.template && data.party.length > 0}
			{@const template = data.template}
			<ul class="party" aria-label={m.display_party()}>
				{#each data.party as member (member.userId)}
					<li class={['member', flashes[member.userId] && `member--${flashes[member.userId]}`]}>
						<div class="member__head">
							{#if member.portrait}
								<img class="member__portrait" src={member.portrait} alt="" />
							{/if}
							<div class="member__who">
								<span class="member__name">{member.name}</span>
								<span class="member__meta">
									{m.character_meta({
										species: member.species,
										className: member.className,
										level: member.level
									})}
								</span>
							</div>
						</div>
						<div class="member__resources">
							{#each template.resources as res (res.key)}
								{@const value = member.resources[res.key] ?? { current: 0, max: 0 }}
								{#if res.display === 'bar'}
									<Bar
										label={localize(res.label)}
										value={value.current}
										max={value.max}
										color={res.color}
										cue={res.key === template.resources[0].key}
									/>
								{:else}
									<Pips
										label={localize(res.label)}
										value={value.current}
										max={value.max}
										color={res.color}
									/>
								{/if}
							{/each}
						</div>
						{#if member.equipped.length > 0}
							<ul class="gear" aria-label={m.display_equipped()}>
								{#each member.equipped as piece (piece.itemId)}
									<li class="gear__item">
										{#if piece.icon}
											<img src={piece.icon} alt="" width="28" height="28" />
										{:else}
											<span class="effect__glyph" aria-hidden="true">
												{piece.name.charAt(0).toUpperCase()}
											</span>
										{/if}
										<span>{piece.name}</span>
									</li>
								{/each}
							</ul>
						{/if}
						{#if member.effects.length > 0}
							<ul class="effects">
								{#each member.effects as effect (effect.id)}
									<li class="effect">
										{#if effect.icon}
											<img src={effect.icon} alt="" width="28" height="28" />
										{:else}
											<span class="effect__glyph" aria-hidden="true">
												{effect.name.charAt(0).toUpperCase()}
											</span>
										{/if}
										<span>{effect.name}</span>
										{#if effect.roundsLeft !== null}
											<span class="effect__rounds">{effect.roundsLeft}</span>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</main>

<style>
	.display {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: var(--color-surface-sunken);
		overflow: hidden;
	}

	/* Everything inside scales with the stage width, so the board looks the same on any TV. */
	.stage {
		position: relative;
		container-type: inline-size;
		display: grid;
		grid-template-rows: auto auto 1fr;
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
		image-rendering: pixelated;
	}

	.stage__shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.55), transparent 35%, rgb(0 0 0 / 0.7));
	}

	.scene,
	.party {
		position: relative;
	}

	.scene {
		grid-row: 1;
		padding: 2.5cqw 3cqw 0;
		text-shadow: 0 2px 8px rgb(0 0 0 / 0.8);
	}

	.scene__title {
		margin: 0;
		font-family: var(--font-pixel);
		font-size: 4cqw;
		color: var(--color-text);
	}

	.scene__description {
		max-width: 70cqw;
		margin: 1cqw 0 0;
		font-size: 1.7cqw;
		color: var(--color-text);
	}

	.initiative {
		position: relative;
		grid-row: 2;
		display: flex;
		align-items: center;
		gap: 1.5cqw;
		padding: 1cqw 3cqw 0;
		font-size: 1.5cqw;
	}

	.initiative__round,
	.initiative__fear {
		padding: 0.5cqw 1cqw;
		background: var(--color-surface-solid);
		box-shadow: 0 0 0 2px var(--color-border-strong);
		font-family: var(--font-pixel);
	}

	.initiative__fear {
		color: var(--color-hp);
	}

	.initiative__order {
		display: flex;
		flex-wrap: wrap;
		gap: 0.8cqw;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.turn {
		display: flex;
		align-items: center;
		gap: 0.8cqw;
		padding: 0.5cqw 1cqw;
		background: var(--color-surface-solid);
		box-shadow: 0 0 0 2px var(--color-border-strong);
	}

	.turn--active {
		background: var(--color-accent);
		box-shadow: 0 0 0 3px var(--color-text);
		color: var(--color-text-inverse);
	}

	.turn--arrived {
		animation: turn-arrive 0.6s steps(6);
	}

	@keyframes turn-arrive {
		from {
			transform: scale(1.12);
			box-shadow: 0 0 0 6px var(--color-accent-strong);
		}
	}

	.turn__value {
		font-family: var(--font-pixel);
	}

	.party {
		grid-row: 3;
		align-self: end;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 1.2cqw;
		margin: 0;
		padding: 0 3cqw 2.5cqw;
		list-style: none;
	}

	.member {
		display: grid;
		align-content: start;
		gap: 0.8cqw;
		min-width: 0;
		padding: 1.2cqw;
		background: var(--color-surface-solid);
		box-shadow: 0 0 0 2px var(--color-border-strong);
		font-size: 1.3cqw;
	}

	.member--damage {
		animation: flash-damage 1.4s ease-out;
		box-shadow: 0 0 0 3px var(--color-hp);
	}

	.member--heal {
		animation: flash-heal 1.4s ease-out;
		box-shadow: 0 0 0 3px var(--color-accent);
	}

	@keyframes flash-damage {
		from {
			background: var(--color-hp);
		}
	}

	@keyframes flash-heal {
		from {
			background: var(--color-accent);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.member--damage,
		.member--heal,
		.turn--arrived {
			animation: none;
		}
	}

	.member__head {
		display: flex;
		align-items: center;
		gap: 1cqw;
		min-width: 0;
	}

	.member__portrait {
		flex: none;
		width: 5cqw;
		height: 5cqw;
		object-fit: cover;
		image-rendering: pixelated;
	}

	.member__who {
		display: grid;
		min-width: 0;
	}

	.member__name {
		overflow: hidden;
		font-family: var(--font-pixel);
		font-size: 1.6cqw;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.member__meta {
		overflow: hidden;
		color: var(--color-text-muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.member__resources {
		display: grid;
		gap: 0.6cqw;
	}

	.join {
		position: absolute;
		top: 2.5cqw;
		right: 3cqw;
		display: grid;
		justify-items: center;
		gap: 0.4cqw;
		padding: 0.8cqw;
		background: var(--color-surface-solid);
		box-shadow: 0 0 0 2px var(--color-border-strong);
		text-shadow: none;
	}

	/* A QR code must stay black on white to scan, whatever the theme. */
	.join__qr {
		display: block;
		width: 11cqw;
		height: 11cqw;
	}

	.join__title {
		margin: 0;
		font-family: var(--font-pixel);
		font-size: 1.2cqw;
	}

	.join__code {
		margin: 0;
		font-family: var(--font-pixel);
		font-size: 1.4cqw;
		color: var(--color-accent);
	}

	.effects,
	.gear {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5cqw;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.effect,
	.gear__item {
		display: inline-flex;
		align-items: center;
		gap: 0.5cqw;
		padding: 0.2cqw 0.7cqw 0.2cqw 0.3cqw;
		background: var(--color-surface-sunken);
		box-shadow: 0 0 0 1px var(--color-border-strong);
	}

	.effect img,
	.gear__item img {
		width: 2cqw;
		height: 2cqw;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.effect__glyph {
		display: grid;
		place-items: center;
		width: 2cqw;
		height: 2cqw;
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-pixel);
	}

	.effect__rounds {
		color: var(--color-accent);
		font-family: var(--font-pixel);
	}
</style>
