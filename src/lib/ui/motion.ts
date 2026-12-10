// Pixel-style motion: eased in discrete steps so things "snap" in like a retro UI. Everything
// that moves must honour prefers-reduced-motion (tokens.css also zeroes CSS animations).

import type { TransitionConfig } from 'svelte/transition';

/** Quantises progress `t` (0..1) into `steps` jumps; the last step is exactly 1. */
export function stepEase(t: number, steps = 5): number {
	if (!Number.isFinite(t) || steps < 2) return 1;
	return Math.min(1, Math.max(0, Math.floor(t * steps) / (steps - 1)));
}

/** CSS for the pop transition at progress `t`. */
export function popStyle(t: number): string {
	const e = stepEase(t);
	return `opacity: ${e}; transform: scale(${0.8 + 0.2 * e});`;
}

export function prefersReducedMotion(): boolean {
	return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Svelte transition: steps in (or out) with a small scale. Instant under reduced motion. */
export function pop(
	_node: Element,
	{ duration = 260 }: { duration?: number } = {}
): TransitionConfig {
	return { duration: prefersReducedMotion() ? 0 : duration, css: popStyle };
}
