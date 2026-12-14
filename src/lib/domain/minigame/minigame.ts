// The minigame framework's shared types and rules: statuses, the settings every game has, the
// result a game reports, the countdown and a seeded random generator. Game-specific rules live in
// ./kinds/, and the list of games in ./registry.ts. No paraglide or Svelte imports here: the
// database schema imports this file.

import { err, ok, type Result } from '#lib/result.ts';

/** `pending` until the player finishes (`success` / `failure`) or the GM cancels it. */
export const MINIGAME_STATUSES = ['pending', 'success', 'failure', 'cancelled'] as const;
export type MinigameStatus = (typeof MINIGAME_STATUSES)[number];

export const DIFFICULTIES = ['easy', 'normal', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** Longest time limit the GM can set, in seconds (0 means no limit). */
export const TIME_LIMIT_MAX = 600;

/** Settings every game gets; a game's own settings come on top. */
export interface CommonParams {
	difficulty: Difficulty;
	/** Seconds the player has once they press Start; 0 means no limit. */
	timeLimit: number;
}

/** What a game component receives: the common settings plus its own (`picks`, ...). */
export type MinigameParams = CommonParams & Record<string, string | number>;

export type MinigameOutcome = 'success' | 'failure';

/** What a game reports when it ends. `score` is optional and means whatever the game says. */
export interface MinigameResult {
	outcome: MinigameOutcome;
	score?: number;
}

/** Props of every game component (see src/lib/components/minigames/registry.ts). */
export interface MinigameProps {
	params: MinigameParams;
	/** Same number every time this minigame is opened: build the puzzle from `createRng(seed)`. */
	seed: number;
	/** Call exactly once when the game is over. The page saves the result and shows it. */
	onfinish: (result: MinigameResult) => void;
}

export const SCORE_MAX = 1_000_000;

/** Checks the result a player's browser posted (`outcome`, optional whole-number `score`). */
export function parseMinigameResult(
	outcome: string,
	score: string
): Result<MinigameResult, 'minigame_result'> {
	if (outcome !== 'success' && outcome !== 'failure') return err('minigame_result');
	if (score.trim() === '') return ok({ outcome });
	const n = Number(score);
	if (!Number.isInteger(n) || n < 0 || n > SCORE_MAX) return err('minigame_result');
	return ok({ outcome, score: n });
}

export const isFinished = (status: MinigameStatus) => status === 'success' || status === 'failure';

/** Whole seconds left on the clock (never below 0), or null when there is no time limit. */
export function secondsLeft(limit: number, startedAt: number, now: number): number | null {
	if (limit <= 0) return null;
	return Math.max(0, Math.ceil(limit - (now - startedAt) / 1000));
}

/** `m:ss` for a countdown. */
export function formatClock(seconds: number): string {
	const s = Math.max(0, Math.floor(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Seeded random numbers in [0, 1) (mulberry32). The same seed gives the same puzzle, so a player
 * who reloads sees the lock they were working on, and specs can pin a puzzle down.
 */
export function createRng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** A whole number in [min, max] from `rng`. */
export function randomInt(rng: () => number, min: number, max: number): number {
	return min + Math.floor(rng() * (max - min + 1));
}
