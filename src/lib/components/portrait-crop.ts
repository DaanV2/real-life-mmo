// Crop math for PortraitCapture. The image is scaled to cover a square viewport of `view` px at
// zoom 1, centred, then shifted by `offset` (viewport px). All functions are pure.

/** Scale that makes the image's short side fill the viewport, times zoom. */
export function coverScale(width: number, height: number, view: number, zoom: number): number {
	return (view / Math.min(width, height)) * zoom;
}

/** How far (viewport px) the image may move on each axis while still covering the viewport. */
export function coverOffsetLimit(width: number, height: number, view: number, zoom: number) {
	const scale = coverScale(width, height, view, zoom);
	return {
		x: Math.max(0, (width * scale - view) / 2),
		y: Math.max(0, (height * scale - view) / 2)
	};
}

/** The square region of the source image (source px) visible in the viewport. */
export function cropRect(
	width: number,
	height: number,
	view: number,
	zoom: number,
	offset: { x: number; y: number }
) {
	const scale = coverScale(width, height, view, zoom);
	const size = view / scale;
	return {
		x: width / 2 - (view / 2 + offset.x) / scale,
		y: height / 2 - (view / 2 + offset.y) / scale,
		size
	};
}

/** Pixel-art look: blocks across the portrait. Fixed, so the preview matches the saved image. */
export const PIXEL_GRID = 40;
