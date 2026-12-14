// Pure logic for animations and optional sound effects. The browser-only parts (WebAudio,
// localStorage) live in sound.svelte.ts; everything decidable without a browser is here.

import type { EventType } from './events';

export const SOUND_NAMES = [
	'toggle',
	'turn',
	'damage',
	'heal',
	'effect_applied',
	'effect_expired',
	'trade',
	'chat',
	'scene',
	'minigame'
] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

/** One synthesised blip: a square/triangle wave at `freq` Hz for `ms` milliseconds. */
export interface Tone {
	freq: number;
	ms: number;
	wave?: 'square' | 'triangle';
}

// Tiny chiptune-style jingles, generated at play time (no audio files to ship).
export const SOUNDS: Record<SoundName, Tone[]> = {
	toggle: [{ freq: 660, ms: 70 }],
	turn: [
		{ freq: 523, ms: 90 },
		{ freq: 784, ms: 140 }
	],
	damage: [
		{ freq: 220, ms: 80, wave: 'triangle' },
		{ freq: 147, ms: 160, wave: 'triangle' }
	],
	heal: [
		{ freq: 523, ms: 70 },
		{ freq: 659, ms: 70 },
		{ freq: 880, ms: 120 }
	],
	effect_applied: [
		{ freq: 392, ms: 70 },
		{ freq: 587, ms: 110 }
	],
	effect_expired: [
		{ freq: 587, ms: 70 },
		{ freq: 392, ms: 110 }
	],
	trade: [
		{ freq: 523, ms: 80 },
		{ freq: 659, ms: 80 },
		{ freq: 784, ms: 80 },
		{ freq: 1047, ms: 160 }
	],
	chat: [{ freq: 880, ms: 90, wave: 'triangle' }],
	scene: [
		{ freq: 330, ms: 120, wave: 'triangle' },
		{ freq: 440, ms: 120, wave: 'triangle' },
		{ freq: 659, ms: 200, wave: 'triangle' }
	],
	minigame: [
		{ freq: 784, ms: 70 },
		{ freq: 988, ms: 70 },
		{ freq: 784, ms: 70 },
		{ freq: 1175, ms: 140 }
	]
};

/** Start/end offsets (seconds) of each tone when played back to back. */
export function scheduleTones(
	tones: Tone[]
): { freq: number; wave: 'square' | 'triangle'; start: number; end: number }[] {
	let at = 0;
	return tones.map((tone) => {
		const start = at;
		at += tone.ms / 1000;
		return { freq: tone.freq, wave: tone.wave ?? 'square', start, end: at };
	});
}

/**
 * Sound for a server event, or null for silence. Chat is announced to both people in the
 * conversation, but only the recipient (`userId`) should hear it. Turn changes and HP changes are
 * detected from the data on the page instead, because the event does not say what changed.
 */
export function soundForEvent(
	type: EventType,
	eventUserId: string | undefined,
	selfId: string | null
): SoundName | null {
	switch (type) {
		case 'effect.applied':
			return 'effect_applied';
		case 'effect.expired':
			return 'effect_expired';
		case 'scene.changed':
			return 'scene';
		case 'chat.message':
			return selfId !== null && eventUserId === selfId ? 'chat' : null;
		default:
			return null;
	}
}

/**
 * Returns a function that reports whether a value changed since the previous call. The first
 * call only records the baseline, so pages do not animate (or beep) when they first load.
 */
export function createChangeTracker<T>(): (value: T) => boolean {
	let seen = false;
	let previous: T;
	return (value) => {
		const changed = seen && value !== previous;
		previous = value;
		seen = true;
		return changed;
	};
}

/**
 * Returns a function that reports whether a list of ids holds one it has not seen before, e.g. a
 * new notice. Like createChangeTracker, the first call only records the baseline.
 */
export function createArrivalTracker(): (ids: readonly string[]) => boolean {
	let seen: Set<string> | undefined;
	return (ids) => {
		const arrived = seen !== undefined && ids.some((id) => !seen!.has(id));
		seen = new Set([...(seen ?? []), ...ids]);
		return arrived;
	};
}

/** Throttle: whether a sound last played at `lastAt` may play again at `now`. */
export function canPlayAgain(lastAt: number | undefined, now: number, gapMs = 150): boolean {
	return lastAt === undefined || now - lastAt >= gapMs;
}

/** Reads `userId` from an SSE event payload; undefined when it is missing or not JSON. */
export function parseEventUserId(data: string): string | undefined {
	try {
		const parsed: unknown = JSON.parse(data);
		if (typeof parsed === 'object' && parsed !== null && 'userId' in parsed) {
			return typeof parsed.userId === 'string' ? parsed.userId : undefined;
		}
	} catch {
		// Not JSON: no sound.
	}
	return undefined;
}
