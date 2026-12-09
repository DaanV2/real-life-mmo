<script lang="ts">
	// Self-hosted fonts (bundled by Vite, no CDN).
	import '@fontsource/pixelify-sans/400.css';
	import '@fontsource/pixelify-sans/600.css';
	import '@fontsource/atkinson-hyperlegible/400.css';
	import '@fontsource/atkinson-hyperlegible/700.css';
	import '#lib/ui/tokens.css';
	import '#lib/ui/forms.css';
	import favicon from '#lib/assets/favicon.svg';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{m.app_name()}</title>
</svelte:head>

{@render children()}
