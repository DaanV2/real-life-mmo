<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Form, FormError, Panel, TextInput } from '#lib/ui/index.ts';

	interface Props {
		error: string | null;
		/** The account was just created. */
		created: boolean;
	}

	let { error, created }: Props = $props();
</script>

<Panel title={m.admin_tv_account()}>
	<p class="hint">{m.admin_tv_account_hint()}</p>
	<Form action="?/createDisplay">
		{#snippet children({ pending })}
			<TextInput label={m.field_username()} name="username" required autocomplete="off" />
			<TextInput
				label={m.field_password()}
				name="password"
				type="password"
				required
				autocomplete="new-password"
			/>
			<TextInput
				label={m.field_password_confirm()}
				name="password_confirm"
				type="password"
				required
				autocomplete="new-password"
			/>
			<FormError message={error} />
			{#if created}
				<p role="status">{m.admin_tv_account_created()}</p>
			{/if}
			<Button type="submit" disabled={pending}>{m.admin_tv_account_create()}</Button>
		{/snippet}
	</Form>
</Panel>

<style>
	.hint {
		margin: 0 0 var(--space-3);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}
</style>
