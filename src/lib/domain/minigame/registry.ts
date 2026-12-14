// The list of minigames the GM can send. To add a game: write its definition and rules in
// ./kinds/<name>.ts, add it to MINIGAMES below, and add its component to
// src/lib/components/minigames/registry.ts. See docs/development/minigames.md.

import { m } from '#lib/paraglide/messages.js';
import { err, ok, type Result } from '#lib/result.ts';
import {
	DIFFICULTIES,
	TIME_LIMIT_MAX,
	type Difficulty,
	type MinigameParams,
	type MinigameStatus
} from './minigame';
import { parseParams, type ParamSpec } from './params';
import { lockpick } from './kinds/lockpick';

export interface MinigameDefinition {
	/** Shown to the GM in the send form and to the player above the game. */
	name: () => string;
	/** One or two sentences telling the player how to play. */
	description: () => string;
	/** The game's own settings, on top of difficulty and time limit. Keys must be unique. */
	params: ParamSpec[];
}

export const MINIGAMES = {
	lockpick
} satisfies Record<string, MinigameDefinition>;

export type MinigameKind = keyof typeof MINIGAMES;
export const MINIGAME_KINDS = Object.keys(MINIGAMES) as MinigameKind[];

export const isMinigameKind = (value: string): value is MinigameKind =>
	Object.hasOwn(MINIGAMES, value);

const DIFFICULTY_LABELS: Record<Difficulty, () => string> = {
	easy: m.minigame_difficulty_easy,
	normal: m.minigame_difficulty_normal,
	hard: m.minigame_difficulty_hard
};

/** Settings every game has. */
export const COMMON_PARAMS: ParamSpec[] = [
	{
		key: 'difficulty',
		type: 'choice',
		label: m.minigame_param_difficulty,
		options: DIFFICULTIES,
		default: 'normal',
		optionLabel: (value) => DIFFICULTY_LABELS[value as Difficulty]?.() ?? value
	},
	{
		key: 'timeLimit',
		type: 'number',
		label: m.minigame_param_time_limit,
		hint: m.minigame_param_time_limit_hint,
		min: 0,
		max: TIME_LIMIT_MAX,
		default: 0
	}
];

/** Every setting of a game, the common ones first. */
export function paramSpecsFor(kind: MinigameKind): ParamSpec[] {
	return [...COMMON_PARAMS, ...MINIGAMES[kind].params];
}

export type MinigameError = 'minigame_kind' | 'minigame_param' | 'minigame_result';

/** Checks the game and its settings from the GM's send form. */
export function parseMinigameRequest(
	kind: string,
	read: (key: string) => string | null
): Result<{ kind: MinigameKind; params: MinigameParams }, MinigameError> {
	if (!isMinigameKind(kind)) return err('minigame_kind');
	const parsed = parseParams(paramSpecsFor(kind), read);
	if (!parsed.ok) return parsed;
	return ok({ kind, params: parsed.value as MinigameParams });
}

/** The game's name, or the raw kind for a game that was removed from the code. */
export function minigameName(kind: string): string {
	return isMinigameKind(kind) ? MINIGAMES[kind].name() : kind;
}

export function difficultyLabel(difficulty: string): string {
	return DIFFICULTY_LABELS[difficulty as Difficulty]?.() ?? difficulty;
}

const STATUS_LABELS: Record<MinigameStatus, () => string> = {
	pending: m.minigame_status_pending,
	success: m.minigame_status_success,
	failure: m.minigame_status_failure,
	cancelled: m.minigame_status_cancelled
};

export const statusLabel = (status: MinigameStatus) => STATUS_LABELS[status]();

const ERROR_MESSAGES: Record<MinigameError | 'minigame_player' | 'minigame_missing', () => string> =
	{
		minigame_kind: m.error_minigame_kind,
		minigame_param: m.error_minigame_param,
		minigame_result: m.error_minigame_result,
		minigame_player: m.error_minigame_player,
		minigame_missing: m.error_minigame_missing
	};

/** Localized message for a minigame error code. */
export function minigameErrorMessage(code: string | null | undefined): string | null {
	return code && code in ERROR_MESSAGES
		? ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES]()
		: null;
}
