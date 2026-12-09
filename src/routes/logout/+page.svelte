<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Panel } from '#lib/ui/index.ts';
</script>

<svelte:head><title>{m.logout_title()} · {m.app_name()}</title></svelte:head>

<main class="logout">
	<Panel title={m.logout_title()}>
		<p>{m.logout_confirm()}</p>
		<form method="POST">
			<Button type="submit" variant="danger" block>{m.nav_logout()}</Button>
		</form>
	</Panel>
</main>

<style>
	.logout {
		display: grid;
		place-items: center;
		min-height: 100dvh;
		padding: var(--space-4);
	}

	.logout :global(section) {
		width: min(100%, 420px);
	}
</style>
