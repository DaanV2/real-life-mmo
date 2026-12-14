<script lang="ts">
	import { paramField, type ParamSpec } from '#lib/domain/minigame/params.ts';
	import { Select, TextInput } from '#lib/ui/index.ts';

	interface Props {
		/** The settings of the chosen game (common ones included). */
		specs: ParamSpec[];
	}

	let { specs }: Props = $props();
</script>

<!-- One control per setting, named `param_<key>` for parseMinigameRequest. -->
{#each specs as spec (spec.key)}
	{#if spec.type === 'choice'}
		<Select label={spec.label()} hint={spec.hint?.()} name={paramField(spec.key)}>
			{#each spec.options as option (option)}
				<option value={option} selected={option === spec.default}>
					{spec.optionLabel?.(option) ?? option}
				</option>
			{/each}
		</Select>
	{:else}
		<TextInput
			label={spec.label()}
			hint={spec.hint?.()}
			name={paramField(spec.key)}
			type="number"
			inputmode="numeric"
			min={spec.min}
			max={spec.max}
			step={1}
			defaultValue={String(spec.default)}
			required
		/>
	{/if}
{/each}
