/** Adds `delta` to a (possibly empty or invalid) number input value and clamps it to [min, max]. */
export function stepValue(value: number, delta: number, min?: number, max?: number): number {
	const base = Number.isFinite(value) ? value : (min ?? 0);
	let next = base + delta;
	if (min !== undefined) next = Math.max(min, next);
	if (max !== undefined) next = Math.min(max, next);
	return next;
}
