import { describe, expect, it } from 'vitest';
import { isTvPanel, TV_PANELS } from './tv-panels';

describe('isTvPanel', () => {
	it('accepts every panel', () => {
		for (const panel of TV_PANELS) expect(isTvPanel(panel)).toBe(true);
	});

	it('rejects anything else', () => {
		expect(isTvPanel('')).toBe(false);
		expect(isTvPanel('chat')).toBe(false);
	});
});
