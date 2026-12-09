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

	.auth :global(form) {
		display: grid;
		gap: var(--space-3);
	}

	.auth :global(label) {
		display: grid;
		gap: var(--space-1);
		font-family: var(--font-pixel);
		font-size: var(--text-sm);
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	.auth :global(input) {
		min-height: var(--tap-target);
		margin: var(--px);
		padding: var(--space-2) var(--space-3);
		border: 0;
		background: var(--color-surface-sunken);
		color: var(--color-text);
		font: inherit;
		font-family: var(--font-body);
		font-size: var(--text-md);
		letter-spacing: normal;
		text-transform: none;
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border),
			var(--px) 0 0 0 var(--color-border),
			0 calc(var(--px) * -1) 0 0 var(--color-border),
			0 var(--px) 0 0 var(--color-border),
			inset var(--px) var(--px) 0 0 var(--color-border-dark);
	}

	.auth :global(.form-error) {
		margin: 0;
		padding: var(--space-2) var(--space-3);
		background: color-mix(in srgb, var(--color-danger) 18%, transparent);
		color: var(--color-text);
		border-left: var(--px) solid var(--color-danger);
	}

	.auth :global(.form-alt) {
		margin: var(--space-2) 0 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
		text-align: center;
	}
</style>
