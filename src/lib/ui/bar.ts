/** Fill percentage (0–100) for a resource bar; tolerates bad input. */
export function barPercent(value: number, max: number): number {
	if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
	return Math.min(100, Math.max(0, (value / max) * 100));
}

/** Resource colours available as design tokens (`--color-<name>` / `--color-<name>-dark`). */
export const RESOURCE_COLORS = ['hp', 'mana', 'stamina', 'hope', 'stress', 'armor'] as const;
export type ResourceColor = (typeof RESOURCE_COLORS)[number];

/** Clamps a pip count into [0, max]. */
export function clampPips(value: number, max: number): number {
	if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
	return Math.min(Math.floor(max), Math.max(0, Math.round(value)));
}
