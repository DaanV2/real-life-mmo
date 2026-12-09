<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head><title>{m.nav_display()} · {m.app_name()}</title></svelte:head>

<!-- Full-screen 16:9 TV board (no navigation). Real content arrives in milestone 3. -->
<main class="display">
	<div class="display__stage">
		<h1>{m.app_name()}</h1>
		<p>{m.display_waiting()}</p>
	</div>
</main>

<style>
	.display {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: var(--color-surface-sunken);
		overflow: hidden;
	}

	.display__stage {
		display: grid;
		place-content: center;
		gap: 2vh;
		width: min(100vw, calc(100vh * 16 / 9));
		aspect-ratio: 16 / 9;
		background:
			radial-gradient(ellipse at 50% 120%, rgb(240 166 64 / 0.18), transparent 60%), var(--color-bg);
		text-align: center;
	}

	.display__stage h1 {
		font-size: clamp(2rem, 6vw, 6rem);
	}

	.display__stage p {
		font-family: var(--font-display);
		font-size: clamp(1rem, 2.4vw, 2.4rem);
		color: var(--color-text-muted);
	}
</style>
