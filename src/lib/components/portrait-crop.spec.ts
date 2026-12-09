import { describe, expect, it } from 'vitest';
import { coverOffsetLimit, coverScale, cropRect } from './portrait-crop';

describe('portrait crop', () => {
	it('fills the viewport with the short side at zoom 1', () => {
		expect(coverScale(1000, 500, 250, 1)).toBe(0.5);
		expect(coverScale(1000, 500, 250, 2)).toBe(1);
	});

	it('crops the centred square at zoom 1 without offset', () => {
		expect(cropRect(1000, 500, 250, 1, { x: 0, y: 0 })).toEqual({ x: 250, y: 0, size: 500 });
	});

	it('moves the crop opposite to the drag direction', () => {
		// Dragging the image right by 50 viewport px (= 100 source px at scale 0.5) shows more of the left.
		expect(cropRect(1000, 500, 250, 1, { x: 50, y: 0 }).x).toBe(150);
	});

	it('limits panning so the image always covers the viewport', () => {
		expect(coverOffsetLimit(1000, 500, 250, 1)).toEqual({ x: 125, y: 0 });
		const rect = cropRect(1000, 500, 250, 1, { x: 125, y: 0 });
		expect(rect.x).toBe(0);
	});

	it('zooming shrinks the crop around the centre', () => {
		expect(cropRect(500, 500, 250, 2, { x: 0, y: 0 })).toEqual({ x: 125, y: 125, size: 250 });
	});
});
