<script lang="ts">
	import SoundToggle from '#lib/components/SoundToggle.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Theme } from '#lib/platform/theme.ts';
	import NavLink from './NavLink.svelte';

	interface Props {
		theme: Theme;
	}

	let { theme }: Props = $props();
</script>

<!-- Theme, sound and logout: the footer of the side nav and of the phone's More sheet. -->
<ThemeToggle {theme} />
<SoundToggle />
<NavLink route="/logout" icon="logout" iconSize={20} label={m.nav_logout()} quiet />
