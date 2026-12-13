// Theme preference: follow the device ("system") or force light/dark. Stored in a cookie so the
// server can render <html data-theme> straight away, without a flash of the wrong theme.

export const THEME_COOKIE = 'rlmmo_theme';
export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export function parseTheme(value: string | undefined | null): Theme {
	return value === 'light' || value === 'dark' ? value : 'system';
}

/** The toggle cycles system → light → dark → system. */
export function nextTheme(theme: Theme): Theme {
	return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
}

/** Value for <html data-theme>; empty means "follow the device". */
export function themeAttribute(theme: Theme): string {
	return theme === 'system' ? '' : theme;
}
