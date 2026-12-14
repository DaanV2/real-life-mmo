<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CHAT_MESSAGE_MAX } from '#lib/domain/chat/chat.ts';
	import { CHAT_DEPENDENCY } from '#lib/platform/events.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { pop } from '#lib/ui/motion.ts';
	import {
		Button,
		EmptyState,
		Form,
		FormError,
		PageHeader,
		Panel,
		TextArea
	} from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let log: HTMLOListElement | undefined = $state();

	// The layout's unread badge loads in parallel with this page, before the messages are marked
	// read. Reload it once when this visit marked something.
	$effect(() => {
		if (data.markedRead > 0) void invalidate(CHAT_DEPENDENCY);
	});

	// Keep the newest message in view.
	$effect(() => {
		void data.messages.length;
		if (log) log.scrollTop = log.scrollHeight;
	});

	const errorText = $derived(
		form?.error === 'empty'
			? m.error_chat_empty()
			: form?.error === 'too_long'
				? m.error_chat_too_long()
				: ''
	);
</script>

<svelte:head>
	<title>{m.chat_with({ name: data.contact.name })} · {m.app_name()}</title>
</svelte:head>

<PageHeader
	title={m.chat_with({ name: data.contact.name })}
	backHref={resolve('/(app)/chat')}
	backLabel={m.chat_back()}
>
	{#if data.user?.role === 'gm' && data.contact.role === 'player'}
		<p>
			<a class="admin-link" href="{resolve('/(app)/admin/minigames')}?to={data.contact.id}">
				{m.chat_send_minigame()}
			</a>
		</p>
	{/if}
</PageHeader>

<Panel>
	{#if data.messages.length === 0}
		<EmptyState message={m.chat_no_messages()} />
	{:else}
		<ol class="log" aria-label={m.chat_messages()} bind:this={log}>
			{#each data.messages as msg (msg.id)}
				<li class={['msg', msg.mine && 'msg--mine']} in:pop>
					<span class="msg__who">{msg.mine ? m.chat_from_me() : data.contact.name}</span>
					<span class="msg__body">{msg.body}</span>
				</li>
			{/each}
		</ol>
	{/if}

	<Form action="?/send" class="compose">
		{#snippet children({ pending })}
			<TextArea
				label={m.chat_field_body()}
				name="body"
				rows={2}
				maxlength={CHAT_MESSAGE_MAX}
				required
			/>
			<FormError message={errorText} />
			<Button type="submit" disabled={pending}>{m.chat_send()}</Button>
		{/snippet}
	</Form>
</Panel>

<style>
	.admin-link {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-target);
		color: var(--color-admin);
	}

	.log {
		display: grid;
		gap: var(--space-2);
		max-height: 50dvh;
		margin: 0 0 var(--space-4);
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}

	.msg {
		display: grid;
		justify-self: start;
		max-width: 85%;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
	}

	.msg--mine {
		justify-self: end;
		background: var(--color-surface-2);
		border-color: var(--color-border-strong);
	}

	.msg__who {
		font-size: var(--text-xs);
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.msg__body {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
