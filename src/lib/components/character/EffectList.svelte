<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import {
		Button,
		EmptyState,
		Form,
		FormError,
		IconTile,
		Panel,
		TextInput,
		Tooltip
	} from '#lib/ui/index.ts';
	import { pop } from '#lib/ui/motion.ts';

	interface Props {
		effects: Array<{
			id: string;
			name: string;
			description: string;
			roundsLeft: number | null;
			icon: string | null;
		}>;
		/** Known effect names, suggested while typing. */
		effectNames?: string[];
		/** Why the last apply or remove failed. */
		error: string | null;
	}

	let { effects, effectNames = [], error }: Props = $props();
</script>

<!-- Active status effects, with the forms to add and remove them (actions on the page). -->
<Panel title={m.effects_title()}>
	{#if effects.length === 0}
		<EmptyState message={m.effects_none()} />
	{:else}
		<ul class="effects">
			{#each effects as effect (effect.id)}
				<li transition:pop>
					<Tooltip
						text={[
							effect.description,
							effect.roundsLeft === null
								? m.effects_until_removed()
								: m.effects_rounds({ rounds: effect.roundsLeft })
						]
							.filter(Boolean)
							.join(' · ')}
					>
						<button
							type="button"
							class="effect"
							aria-label={m.effects_icon_fallback({ name: effect.name })}
						>
							<IconTile name={effect.name} src={effect.icon} size="24px" class="effect__icon" />
							<span class="effect__name">{effect.name}</span>
							{#if effect.roundsLeft !== null}
								<span class="effect__rounds">{effect.roundsLeft}</span>
							{/if}
						</button>
					</Tooltip>
					<Form action="?/removeEffect" bare>
						<input type="hidden" name="effect_id" value={effect.id} />
						<Button
							type="submit"
							variant="ghost"
							aria-label={m.effects_remove({ name: effect.name })}
						>
							×
						</Button>
					</Form>
				</li>
			{/each}
		</ul>
	{/if}
	<details class="add-effect">
		<summary class="add-effect__button">
			<Icon name="plus" size={20} />{m.effects_add()}
		</summary>
		<Form action="?/applyEffect">
			{#snippet children({ pending })}
				<TextInput
					label={m.effects_field_name()}
					name="effect_name"
					list="effect-names"
					required
					maxlength={30}
				/>
				<datalist id="effect-names">
					{#each effectNames as name (name)}<option value={name}></option>{/each}
				</datalist>
				<TextInput
					label={m.effects_field_description()}
					name="effect_description"
					maxlength={300}
				/>
				<TextInput
					label={m.effects_field_rounds()}
					name="effect_rounds"
					inputmode="numeric"
					pattern="[0-9]*"
				/>
				<FormError message={error} />
				<Button type="submit" disabled={pending}>{m.effects_apply()}</Button>
			{/snippet}
		</Form>
	</details>
</Panel>

<style>
	.effects {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.effects li {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}

	.add-effect {
		margin-top: var(--space-4);
	}

	/* A button-shaped disclosure, so it reads as an action and not a link. */
	.add-effect__button {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: 0 var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-control);
		background: var(--color-surface-2);
		color: var(--color-text);
		font-family: var(--font-display);
		font-weight: 600;
		cursor: pointer;
		list-style: none;
	}

	.add-effect__button::-webkit-details-marker {
		display: none;
	}

	.add-effect[open] .add-effect__button {
		margin-bottom: var(--space-4);
	}

	.add-effect__button :global(svg) {
		color: var(--color-accent);
	}

	.effect {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: 0 var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-pill);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		font: inherit;
		cursor: help;
	}

	.effect :global(.effect__icon) {
		image-rendering: pixelated;
	}

	.effect__rounds {
		font-family: var(--font-display);
		color: var(--color-accent);
	}
</style>
