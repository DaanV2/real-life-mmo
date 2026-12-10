// Pure helpers for the TV party board.

export type Flash = 'damage' | 'heal';

/** Which flash a value change deserves; null when it is the first value or did not change. */
export function flashFor(previous: number | undefined, current: number): Flash | null {
	if (previous === undefined || previous === current) return null;
	return current < previous ? 'damage' : 'heal';
}

/**
 * Compares the party's first resource (HP) between two snapshots, keyed by character id, and
 * returns the flash to show on each character whose value moved.
 */
export function partyFlashes(
	previous: Record<string, number>,
	current: Record<string, number>
): Record<string, Flash> {
	const flashes: Record<string, Flash> = {};
	for (const [id, value] of Object.entries(current)) {
		const flash = flashFor(previous[id], value);
		if (flash) flashes[id] = flash;
	}
	return flashes;
}
