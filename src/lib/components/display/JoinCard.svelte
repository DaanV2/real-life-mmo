<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { QrSvg } from '#lib/platform/qr.ts';
	import { QrCode } from '#lib/ui/index.ts';
	import { edge } from '#lib/ui/motion.ts';

	interface Props {
		join: { url: string; code: string; svg: QrSvg };
	}

	let { join }: Props = $props();
</script>

<div
	class="join tv-plate"
	aria-label={m.display_join_title()}
	role="group"
	transition:edge|global={{ x: 6 }}
>
	<QrCode
		class="join__qr"
		size={join.svg.size}
		path={join.svg.path}
		label={m.display_join_qr_label({ url: join.url })}
	/>
	<p class="join__title">{m.display_join_title()}</p>
	<p class="join__code">{join.code}</p>
</div>

<style>
	.join {
		display: grid;
		justify-items: center;
		gap: 0.3cqw;
		padding: 0.8cqw;
		background: var(--color-surface-solid);
	}

	/* A QR code must stay black on white to scan, whatever the theme. */
	.join :global(.join__qr) {
		display: block;
		width: 10cqw;
		height: 10cqw;
	}

	.join__title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 1.1cqw;
	}

	.join__code {
		margin: 0;
		font-family: var(--font-display);
		font-size: 1.6cqw;
		letter-spacing: 0.08em;
		color: var(--color-accent);
	}
</style>
