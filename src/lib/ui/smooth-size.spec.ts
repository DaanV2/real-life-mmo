import { describe, expect, it } from 'vitest';
import { sizeChanged } from './smooth-size';

describe('sizeChanged', () => {
	it('ignores sub-pixel noise', () => {
		expect(sizeChanged({ width: 100, height: 40 }, { width: 100.4, height: 40.2 })).toBe(false);
	});

	it('notices a taller or wider box', () => {
		expect(sizeChanged({ width: 100, height: 40 }, { width: 100, height: 58 })).toBe(true);
		expect(sizeChanged({ width: 100, height: 40 }, { width: 130, height: 40 })).toBe(true);
	});
});
