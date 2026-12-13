<script lang="ts">
	import { resolve } from '$app/paths';
	import { badgeLabel } from '#lib/domain/chat/chat.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge, EmptyState, PageHeader, Panel } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.chat_title()} · {m.app_name()}</title></svelte:head>

<PageHeader title={m.chat_title()} />

<Panel title={m.chat_contacts()}>
	{#if data.contacts.length === 0}
		<EmptyState message={m.chat_none()} />
	{:else}
		<ul class="contacts">
			{#each data.contacts as contact (contact.id)}
				<li>
					<a class="contact" href={resolve('/(app)/chat/[id]', { id: contact.id })}>
						<span class="contact__text">
							<strong>{contact.name}</strong>
							{#if contact.role === 'gm'}<span class="muted">{m.chat_role_gm()}</span>{/if}
							{#if contact.lastMessage}
								<span class="contact__last muted">{contact.lastMessage}</span>
							{/if}
						</span>
						{#if contact.unread > 0}
							<Badge class="unread">
								<span aria-hidden="true">{badgeLabel(contact.unread)}</span>
								<span class="sr-only">{m.chat_unread({ count: contact.unread })}</span>
							</Badge>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</Panel>

<style>
	.contacts {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.contact {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		text-decoration: none;
	}

	.contact__text {
		display: grid;
		min-width: 0;
	}

	.contact__last {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.contact :global(.unread) {
		flex: none;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
