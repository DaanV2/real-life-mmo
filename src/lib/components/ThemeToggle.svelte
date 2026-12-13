<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { THEME_COOKIE, nextTheme, themeAttribute, type Theme } from '#lib/platform/theme.ts';
	import Icon from './Icon.svelte';

	interface Props {
		/** Current preference, from the cookie (root layout data). */
		theme: Theme;
	}

	let props: Props = $props();
	let theme = $state(untrack(() => props.theme));

	const labels: Record<Theme, () => string> = {
		system: m.theme_system,
		light: m.theme_light,
		dark: m.theme_dark
	};
	const icons = { system: 'auto', light: 'sun', dark: 'moon' } as const;

	function toggle() {
		theme = nextTheme(theme);
		document.documentElement.dataset.theme = themeAttribute(theme);
		document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
	}
</script>

<button
	type="button"
	class="theme"
	onclick={toggle}
	aria-label={m.theme_toggle({ theme: labels[theme]() })}
>
	<Icon name={icons[theme]} size={20} />
	<span>{labels[theme]()}</span>
</button>

<style>
	.theme {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-3);
		border: 0;
		border-radius: var(--radius-control);
		background: transparent;
		color: var(--color-text-muted);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}

	@media (hover: hover) {
		.theme:hover {
			background: var(--color-surface-sunken);
			color: var(--color-text);
		}
	}
</style>
