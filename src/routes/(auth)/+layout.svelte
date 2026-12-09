<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<main class="auth">
	<p class="auth__brand">{m.app_name()}</p>
	<div class="auth__card">
		{@render children()}
	</div>
</main>

<style>
	.auth {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: var(--space-5);
		min-height: 100dvh;
		padding: var(--space-5) var(--space-4);
	}

	.auth__brand {
		margin: 0;
		font-family: var(--font-pixel);
		font-size: var(--text-lg);
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	.auth__card {
		width: min(100%, 420px);
	}
</style>
