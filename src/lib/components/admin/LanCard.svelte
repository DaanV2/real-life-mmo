<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { QrSvg } from '#lib/platform/qr.ts';
	import { Panel, QrCode } from '#lib/ui/index.ts';

	interface Props {
		/** The address phones open, with its QR code. */
		lan: { url: string; svg: QrSvg };
		lanUrls: string[];
	}

	let { lan, lanUrls }: Props = $props();
</script>

<Panel title={m.admin_lan_title()}>
	<p class="active__meta">{m.admin_lan_hint()}</p>
	<p class="lan__url">{lan.url}</p>
	{#if lanUrls.length > 1}
		<ul class="lan__others">
			{#each lanUrls as other (other)}
				<li>{other}</li>
			{/each}
		</ul>
	{/if}
	<QrCode
		class="lan__qr"
		size={lan.svg.size}
		path={lan.svg.path}
		label={m.admin_lan_qr_label({ url: lan.url })}
	/>
</Panel>

<style>
	.active__meta {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.lan__url {
		margin: var(--space-2) 0;
		font-family: var(--font-display);
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}

	.lan__others {
		margin: 0 0 var(--space-3);
		padding-left: var(--space-4);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	:global(.lan__qr) {
		display: block;
		width: min(100%, 240px);
		height: auto;
	}
</style>
