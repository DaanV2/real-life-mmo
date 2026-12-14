// Lockpicking: a marker sweeps along each pin's track; set the pin while the marker is in the sweet
// spot. A miss snaps a pick; run out of picks and the lock holds. The reference game for the
// minigame framework: see docs/development/minigames.md.

import { m } from '#lib/paraglide/messages.js';
import { createRng, type Difficulty } from '../minigame';
import type { MinigameDefinition } from '../registry';

export const lockpick: MinigameDefinition = {
	name: m.minigame_lockpick_name,
	description: m.minigame_lockpick_description,
	params: [
		{
			key: 'picks',
			type: 'number',
			label: m.minigame_lockpick_picks,
			hint: m.minigame_lockpick_picks_hint,
			min: 1,
			max: 10,
			default: 3
		}
	]
};

/** One pin: the sweet spot (`center` ± `width / 2`, on a 0-1 track) and the marker's speed. */
export interface Pin {
	center: number;
	width: number;
	/** Milliseconds for the marker to go across and back. */
	periodMs: number;
}

const SETTINGS: Record<Difficulty, { pins: number; width: number; periodMs: number }> = {
	easy: { pins: 3, width: 0.24, periodMs: 2400 },
	normal: { pins: 4, width: 0.16, periodMs: 1800 },
	hard: { pins: 5, width: 0.1, periodMs: 1300 }
};

/** The pins of a lock. The same difficulty and seed always give the same lock. */
export function lockpickPins(difficulty: Difficulty, seed: number): Pin[] {
	const rng = createRng(seed);
	const { pins, width, periodMs } = SETTINGS[difficulty];
	// Keep the sweet spot off the very ends, where the marker turns around and lingers.
	const margin = width / 2 + 0.08;
	return Array.from({ length: pins }, () => ({
		center: margin + rng() * (1 - 2 * margin),
		width,
		periodMs: Math.round(periodMs * (0.8 + rng() * 0.4))
	}));
}

/** Marker position on the track (0-1) after `elapsedMs`: across and back, at an even speed. */
export function markerPosition(elapsedMs: number, periodMs: number): number {
	const phase = (((elapsedMs % periodMs) + periodMs) % periodMs) / periodMs;
	return phase < 0.5 ? phase * 2 : 2 - phase * 2;
}

/** Whether the marker at `position` is inside the pin's sweet spot. */
export function hitsPin(position: number, pin: Pin): boolean {
	return Math.abs(position - pin.center) <= pin.width / 2;
}
