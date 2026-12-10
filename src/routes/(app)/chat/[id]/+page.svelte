<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CHAT_MESSAGE_MAX } from '#lib/chat.ts';
	import { CHAT_DEPENDENCY } from '#lib/events.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { pop } from '#lib/ui/motion.ts';
	import { Button, Panel } from '#lib/ui/index.ts';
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

<p><a href={resolve('/(app)/chat')}>{m.chat_back()}</a></p>
<h1>{m.chat_with({ name: data.contact.name })}</h1>

<Panel>
	{#if data.messages.length === 0}
		<p class="muted">{m.chat_no_messages()}</p>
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

	<form method="POST" action="?/send" class="form compose" use:enhance>
		<label>
			<span>{m.chat_field_body()}</span>
			<textarea name="body" rows="2" maxlength={CHAT_MESSAGE_MAX} required></textarea>
		</label>
		{#if errorText}<p class="error" role="alert">{errorText}</p>{/if}
		<Button type="submit">{m.chat_send()}</Button>
	</form>
</Panel>

<style>
	.muted {
		color: var(--color-text-muted);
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

	.error {
		margin: 0;
		color: var(--color-danger);
	}
</style>
