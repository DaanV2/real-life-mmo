<script lang="ts">
	import { badgeLabel } from '#lib/domain/chat/chat.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		/** Unread chat messages; nothing is shown for zero. */
		count: number;
	}

	let { count }: Props = $props();
</script>

{#if count > 0}
	<span class="unread">
		<span aria-hidden="true">{badgeLabel(count)}</span>
		<span class="sr-only">{m.chat_unread({ count })}</span>
	</span>
{/if}

<style>
	/* Unread chat badge on the Chat link/tab. */
	.unread {
		min-width: 1.25rem;
		padding: 0 var(--space-1);
		border-radius: var(--radius-control);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-size: var(--text-xs);
		font-weight: 700;
		line-height: 1.25rem;
		text-align: center;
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
