<script lang="ts">
	import { untrack } from 'svelte';
	import LiveUpdates from '#lib/components/LiveUpdates.svelte';
	import SoundToggle from '#lib/components/SoundToggle.svelte';
	import { partyFlashes, type Flash } from '#lib/display.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/templates/index.ts';
	import { watchTurn } from '#lib/turn-cue.svelte.ts';
	import { PortraitFrame } from '#lib/ui/index.ts';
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

{#snippet chips(member: (typeof data.party)[number])}
	{#if member.equipped.length > 0 || member.effects.length > 0}
		<div class="chips">
			{#if member.equipped.length > 0}
				<ul class="chiplist" aria-label={m.display_equipped()}>
					{#each member.equipped as piece (piece.itemId)}
						<li class="chip">
							{#if piece.icon}
								<img src={piece.icon} alt="" />
							{:else}
								<span class="glyph" aria-hidden="true">{piece.name.charAt(0).toUpperCase()}</span>
							{/if}
							<span>{piece.name}</span>
						</li>
					{/each}
				</ul>
			{/if}
			{#if member.effects.length > 0}
				<ul class="chiplist">
					{#each member.effects as effect (effect.id)}
						<li class="chip chip--effect">
							{#if effect.icon}
								<img src={effect.icon} alt="" />
							{:else}
								<span class="glyph" aria-hidden="true">{effect.name.charAt(0).toUpperCase()}</span>
							{/if}
							<span>{effect.name}</span>
							{#if effect.roundsLeft !== null}<span class="chip__rounds">
									{effect.roundsLeft}
								</span>{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
{/snippet}

<!-- Full-screen 16:9 TV board (no navigation). Everything is sized in cqw, so it scales with the screen. -->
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
		</header>

		<aside class="right">
			{#if data.join}
				<div class="join" aria-label={m.display_join_title()} role="group">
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
				</div>
			{/if}

			{#if data.combat?.active}
				{@const combat = data.combat}
				<section class="initiative" aria-label={m.display_initiative()}>
					<header class="initiative__head">
						<span>{m.display_round({ round: combat.round })}</span>
						{#if combat.mode === 'spotlight'}
							<span class="initiative__fear">{m.display_fear({ fear: combat.fear })}</span>
						{/if}
					</header>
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
		</aside>

		{#if data.template && data.party.length > 0}
			{@const template = data.template}
			<ul class={['party', data.party.length > 3 && 'party--two']} aria-label={m.display_party()}>
				{#each data.party as member (member.userId)}
					<li class={['member', flashes[member.userId] && `member--${flashes[member.userId]}`]}>
						<PortraitFrame src={member.portrait} name={member.name} size="5.6cqw" />
						<div class="member__body">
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
							<div class="meters">
								{#each template.resources as res (res.key)}
									{@const value = member.resources[res.key] ?? { current: 0, max: 0 }}
									<div
										class="meter"
										style:--tone={`var(--color-${res.color})`}
										style:--tone-dark={`var(--color-${res.color}-dark)`}
									>
										<span class="meter__label">{localize(res.label)}</span>
										{#if res.display === 'bar'}
											<span
												class="bar"
												role="meter"
												aria-label={localize(res.label)}
												aria-valuemin={0}
												aria-valuemax={value.max}
												aria-valuenow={value.current}
											>
												<span
													class="bar__fill"
													style:width={`${value.max > 0 ? Math.min(100, (value.current / value.max) * 100) : 0}%`}
												></span>
											</span>
										{:else}
											<span
												class="pips"
												role="meter"
												aria-label={localize(res.label)}
												aria-valuemin={0}
												aria-valuemax={value.max}
												aria-valuenow={value.current}
											>
												{#each { length: value.max }, i (i)}
													<span class={['pip', i < value.current && 'pip--on']}></span>
												{/each}
											</span>
										{/if}
										<span class="meter__value">{value.current}/{value.max}</span>
									</div>
								{/each}
							</div>
							{@render chips(member)}
						</div>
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

	/* The glass plates all share one look. */
	.scene,
	.member,
	.join,
	.initiative {
		border: 1px solid var(--color-border-strong);
		border-radius: 1.2cqw;
		background: color-mix(in srgb, var(--color-surface-solid) 78%, transparent);
		backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		-webkit-backdrop-filter: blur(var(--glass-blur)) saturate(1.2);
		box-shadow: 0 1cqw 3cqw -1cqw rgb(0 6 20 / 0.7);
	}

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

	.join {
		display: grid;
		justify-items: center;
		gap: 0.3cqw;
		padding: 0.8cqw;
		background: var(--color-surface-solid);
	}

	/* A QR code must stay black on white to scan, whatever the theme. */
	.join__qr {
		display: block;
		width: 10cqw;
		height: 10cqw;
	}

	.join__title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 1.1cqw;
	}

	.join__code {
		margin: 0;
		font-family: var(--font-display);
		font-size: 1.6cqw;
		letter-spacing: 0.08em;
		color: var(--color-accent);
	}

	.initiative {
		width: 100%;
		padding: 0.9cqw;
	}

	.initiative__head {
		display: flex;
		justify-content: space-between;
		margin-bottom: 0.6cqw;
		font-family: var(--font-display);
		font-size: 1.3cqw;
		font-weight: 600;
		color: var(--color-accent);
	}

	.initiative__fear {
		color: var(--color-hp);
	}

	.initiative__order {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.4cqw;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.turn {
		min-width: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.8cqw;
		padding: 0.4cqw 0.8cqw;
		border-radius: 0.7cqw;
		background: var(--color-surface-sunken);
		font-size: 1.25cqw;
	}

	.turn__name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.turn--active {
		background: var(--color-accent);
		box-shadow: 0 0 1.6cqw var(--color-glow);
		color: var(--color-text-inverse);
		font-weight: 700;
	}

	.turn--arrived {
		animation: turn-arrive 0.6s ease-out;
	}

	@keyframes turn-arrive {
		from {
			transform: scale(1.12);
			box-shadow: 0 0 0 0.5cqw var(--color-accent-strong);
		}
	}

	.turn__value {
		font-family: var(--font-display);
		font-weight: 600;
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

	.member {
		display: flex;
		gap: 0.9cqw;
		min-width: 0;
		padding: 0.6cqw 0.9cqw 0.6cqw 0.8cqw;
		font-size: 1cqw;
	}

	.member--damage {
		animation: flash-damage 1.4s ease-out;
	}

	.member--heal {
		animation: flash-heal 1.4s ease-out;
	}

	@keyframes flash-damage {
		from {
			background: var(--color-hp);
			box-shadow: 0 0 2cqw var(--color-hp);
		}
	}

	@keyframes flash-heal {
		from {
			background: var(--color-accent);
			box-shadow: 0 0 2cqw var(--color-accent);
		}
	}

	.member__body {
		display: grid;
		flex: 1;
		align-content: start;
		gap: 0.4cqw;
		min-width: 0;
	}

	.member__who {
		display: grid;
		min-width: 0;
	}

	.member__name {
		overflow: hidden;
		font-family: var(--font-display);
		font-size: 1.5cqw;
		font-weight: 600;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.member__meta {
		overflow: hidden;
		font-size: 1cqw;
		color: var(--color-text-muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meters {
		display: grid;
		gap: 0.1cqw;
	}

	/* One resource: label, bar or pips, value. */
	.meter {
		display: grid;
		grid-template-columns: 3.8cqw minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.5cqw;
		font-size: 0.95cqw;
		line-height: 1.2;
	}

	.meter__label {
		overflow: hidden;
		font-weight: 700;
		color: var(--color-text-muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meter__value {
		font-family: var(--font-display);
		font-weight: 600;
	}

	.bar {
		height: 0.9cqw;
		border-radius: 0.5cqw;
		background: var(--tone-dark);
		overflow: hidden;
	}

	.bar__fill {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--tone);
		box-shadow: 0 0 0.8cqw var(--tone);
	}

	.pips {
		display: flex;
		gap: 0.45cqw;
		padding: 0.2cqw 0 0.2cqw 0.2cqw;
	}

	/* Diamonds, like the sheet. */
	.pip {
		flex: none;
		width: 0.75cqw;
		height: 0.75cqw;
		border: 0.12cqw solid color-mix(in srgb, var(--tone) 60%, transparent);
		border-radius: 0.15cqw;
		transform: rotate(45deg);
	}

	.pip--on {
		border-color: var(--tone);
		background: var(--tone);
		box-shadow: 0 0 0.6cqw var(--tone);
	}

	.chips {
		display: grid;
		gap: 0.3cqw;
	}

	.chiplist {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4cqw;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.4cqw;
		padding: 0.15cqw 0.6cqw 0.15cqw 0.25cqw;
		border: 1px solid var(--color-border);
		border-radius: 999px;
		background: var(--color-surface-sunken);
		font-size: 0.95cqw;
	}

	.chip--effect {
		border-color: var(--color-border-strong);
	}

	.chip img,
	.glyph {
		width: 1.5cqw;
		height: 1.5cqw;
		border-radius: 50%;
		object-fit: cover;
	}

	.glyph {
		display: grid;
		place-items: center;
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-size: 0.9cqw;
	}

	.chip__rounds {
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-accent);
	}

	@media (prefers-reduced-motion: reduce) {
		.member--damage,
		.member--heal,
		.turn--arrived {
			animation: none;
		}
	}
</style>
