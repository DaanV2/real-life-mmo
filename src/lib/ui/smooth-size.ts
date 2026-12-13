// Svelte action: when a box's content changes (new text, an extra line), its size glides to the
// new size instead of jumping. CSS cannot transition `auto`, so the box is measured before and
// after and animated between the two with the Web Animations API.

import { prefersReducedMotion } from './motion';

export interface Size {
	width: number;
	height: number;
}

/** Changes under a pixel are rounding noise, not a text update. */
export function sizeChanged(from: Size, to: Size): boolean {
	return Math.abs(from.width - to.width) >= 1 || Math.abs(from.height - to.height) >= 1;
}

function measure(node: Element): Size {
	const { width, height } = node.getBoundingClientRect();
	return { width, height };
}

function frame({ width, height }: Size): Keyframe {
	return {
		width: `${width}px`,
		height: `${height}px`,
		boxSizing: 'border-box',
		overflow: 'hidden'
	};
}

export function smoothSize(node: HTMLElement, { duration = 280 }: { duration?: number } = {}) {
	if (typeof ResizeObserver === 'undefined') return {};

	let settled = measure(node);
	let animation: Animation | undefined;

	/** Animates from `from` to the box's natural size, which is measured with no animation running. */
	function glide(from: Size) {
		const to = measure(node);
		settled = to;
		if (prefersReducedMotion() || !sizeChanged(from, to)) return;
		animation = node.animate([frame(from), frame(to)], {
			duration,
			easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
			fill: 'forwards'
		});
		const current = animation;
		current.onfinish = () => {
			// Hold the end size while checking the natural one: text may have changed meanwhile.
			current.cancel();
			animation = undefined;
			glide(to);
		};
	}

	const observer = new ResizeObserver(() => {
		// Our own animation resizes the box too; the check at its end catches real changes.
		if (animation) return;
		glide(settled);
	});
	observer.observe(node);

	return {
		destroy() {
			observer.disconnect();
			animation?.cancel();
		}
	};
}
