<script lang="ts">
	import { localize } from '#lib/domain/template/index.ts';
	import type { ResourceDef } from '#lib/domain/template/types.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Flash } from '#lib/platform/display.ts';
	import type { PartyMember } from '#lib/server/party.ts';
	import { Chip, PortraitFrame } from '#lib/ui/index.ts';
	import { smoothSize } from '#lib/ui/smooth-size.ts';

	interface Props {
		member: PartyMember;
		/** The resources of the campaign's rule template, in display order. */
		resources: ResourceDef[];
		/** Set for a moment after the member took damage or was healed. */
		flash?: Flash;
	}

	let { member, resources, flash }: Props = $props();
</script>

<li class={['member', 'tv-plate', flash && `member--${flash}`]} use:smoothSize>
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
			{#each resources as res (res.key)}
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
		{#if member.equipped.length > 0 || member.effects.length > 0}
			<div class="chips">
				{#if member.equipped.length > 0}
					<ul class="chiplist" aria-label={m.display_equipped()}>
						{#each member.equipped as piece (piece.itemId)}
							<li><Chip name={piece.name} icon={piece.icon} /></li>
						{/each}
					</ul>
				{/if}
				{#if member.effects.length > 0}
					<ul class="chiplist">
						{#each member.effects as effect (effect.id)}
							<li>
								<Chip name={effect.name} icon={effect.icon} class="chip--effect">
									{#if effect.roundsLeft !== null}<span class="chip__rounds">
											{effect.roundsLeft}
										</span>{/if}
								</Chip>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
	</div>
</li>

<style>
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
		/* Chips are sized in em. */
		font-size: 0.95cqw;
	}

	.chiplist li {
		display: flex;
	}

	.chiplist :global(.chip--effect) {
		border-color: var(--color-border-strong);
	}

	.chip__rounds {
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-accent);
	}

	@media (prefers-reduced-motion: reduce) {
		.member--damage,
		.member--heal {
			animation: none;
		}
	}
</style>
