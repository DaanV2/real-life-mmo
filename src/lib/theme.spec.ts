import { describe, expect, it } from 'vitest';
import { nextTheme, parseTheme, themeAttribute } from './theme';

describe('theme', () => {
	it('parses the cookie, defaulting to the device setting', () => {
		expect(parseTheme('light')).toBe('light');
		expect(parseTheme('dark')).toBe('dark');
		expect(parseTheme(undefined)).toBe('system');
		expect(parseTheme('neon')).toBe('system');
	});

	it('cycles system → light → dark', () => {
		expect(nextTheme('system')).toBe('light');
		expect(nextTheme('light')).toBe('dark');
		expect(nextTheme('dark')).toBe('system');
	});

	it('leaves data-theme empty for system', () => {
		expect(themeAttribute('system')).toBe('');
		expect(themeAttribute('dark')).toBe('dark');
	});
});
