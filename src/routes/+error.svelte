<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { Panel } from '#lib/ui/index.ts';
</script>

<main class="error">
	<Panel title={`${page.status}`}>
		<h1>{m.error_title()}</h1>
		<p>{page.error?.message}</p>
		<a href={resolve('/')}>{m.error_home()}</a>
	</Panel>
</main>

<style>
	.error {
		display: grid;
		place-items: center;
		min-height: 100dvh;
		padding: var(--space-4);
	}
</style>
