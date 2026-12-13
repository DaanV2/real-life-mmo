<script lang="ts">
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import { formatInviteCode } from '#lib/domain/auth/invite-code.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Campaign, SignupMode } from '#lib/server/db/schema.ts';
	import { Button, EmptyState, Form, FormError, Panel, Select } from '#lib/ui/index.ts';

	interface Props {
		/** The active campaign, if there is one. */
		campaign: Campaign | undefined;
		templateName: (id: string) => string;
		signupModes: readonly SignupMode[];
		/** Error from regenerating the code or saving the sign-up mode. */
		error: string | null;
	}

	let { campaign, templateName, signupModes, error }: Props = $props();

	const active = $derived(campaign);
	const signupLabels = {
		invite: m.signup_mode_invite,
		open: m.signup_mode_open,
		closed: m.signup_mode_closed
	};
</script>

<Panel title={m.admin_active_campaign()} variant="accent">
	{#if active}
		<p class="active__name">{active.name}</p>
		<p class="active__meta">{templateName(active.templateId)}</p>

		<div class="invite">
			<span class="invite__label">{m.admin_invite_code()}</span>
			<output class="invite__code" aria-label={m.admin_invite_code()}>
				{formatInviteCode(active.inviteCode)}
			</output>
			<p class="invite__hint">{m.admin_invite_hint()}</p>
			<Form action="?/regenerate" bare>
				{#snippet children({ pending })}
					<input type="hidden" name="campaign_id" value={active.id} />
					<ConfirmButton
						message={m.admin_new_code_confirm()}
						formaction="?/regenerate"
						variant="secondary"
						confirmLabel={m.admin_new_code()}
						disabled={pending}
					>
						{m.admin_new_code()}
					</ConfirmButton>
				{/snippet}
			</Form>
		</div>

		<Form action="?/signupMode" class="inline-form">
			{#snippet children({ pending })}
				<input type="hidden" name="campaign_id" value={active.id} />
				<Select label={m.field_signup_mode()} name="signup_mode">
					{#each signupModes as mode (mode)}
						<option value={mode} selected={active.signupMode === mode}>
							{signupLabels[mode]()}
						</option>
					{/each}
				</Select>
				<Button type="submit" variant="secondary" disabled={pending}>{m.admin_save()}</Button>
			{/snippet}
		</Form>
		<FormError message={error} />
	{:else}
		<EmptyState message={m.admin_no_campaign()} />
	{/if}
</Panel>

<style>
	.active__name {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-xl);
		color: var(--color-accent-strong);
	}

	.active__meta,
	.invite__hint {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.invite {
		display: grid;
		justify-items: start;
		gap: var(--space-2);
		margin: var(--space-4) 0;
	}

	.invite__label {
		font-family: var(--font-display);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.invite__code {
		font-family: var(--font-display);
		font-size: var(--text-2xl);
		color: var(--color-text);
	}

	:global(.inline-form) {
		grid-template-columns: 1fr auto;
		align-items: end;
	}
</style>
