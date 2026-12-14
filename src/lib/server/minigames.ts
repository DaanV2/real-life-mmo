import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { contactName } from '#lib/domain/chat/chat.ts';
import type {
	MinigameParams,
	MinigameResult,
	MinigameStatus
} from '#lib/domain/minigame/minigame.ts';
import { err, type Outcome } from '#lib/result.ts';
import { getDb } from './db';
import { minigames, users } from './db/schema';
import { emit } from './events';

export interface MinigameRow {
	id: string;
	kind: string;
	params: MinigameParams;
	seed: number;
	status: MinigameStatus;
	score: number | null;
	playerId: string;
	playerName: string;
	createdAt: number;
	finishedAt: number | null;
	/** The GM dismissed the result notice. */
	seen: boolean;
}

const HISTORY_LIMIT = 50;

function rows(where: ReturnType<typeof and>, limit = HISTORY_LIMIT): MinigameRow[] {
	return getDb()
		.select({
			game: minigames,
			username: users.username,
			displayName: users.displayName
		})
		.from(minigames)
		.innerJoin(users, eq(users.id, minigames.toUserId))
		.where(where)
		.orderBy(desc(minigames.createdAt))
		.limit(limit)
		.all()
		.map(({ game, ...user }) => ({
			id: game.id,
			kind: game.kind,
			params: game.params,
			seed: game.seed,
			status: game.status,
			score: game.score,
			playerId: game.toUserId,
			playerName: contactName(user),
			createdAt: game.createdAt.getTime(),
			finishedAt: game.finishedAt?.getTime() ?? null,
			seen: game.seenAt !== null
		}));
}

const notify = (campaignId: string, playerId: string) =>
	emit({ type: 'minigame.updated', campaignId, userId: playerId });

/** A fresh 32-bit seed for a new puzzle. */
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Sends a minigame to a player of the campaign. */
export function sendMinigame(
	campaignId: string,
	gmId: string,
	playerId: string,
	kind: string,
	params: MinigameParams
): Outcome<'minigame_player'> {
	const db = getDb();
	const player = db
		.select({ id: users.id })
		.from(users)
		.where(and(eq(users.id, playerId), eq(users.role, 'player'), eq(users.campaignId, campaignId)))
		.get();
	if (!player) return err('minigame_player');
	db.insert(minigames)
		.values({ campaignId, fromUserId: gmId, toUserId: playerId, kind, params, seed: newSeed() })
		.run();
	notify(campaignId, playerId);
	return { ok: true };
}

/** Every recent minigame of the campaign, newest first (the GM's list). */
export function listMinigames(campaignId: string): MinigameRow[] {
	return rows(and(eq(minigames.campaignId, campaignId)));
}

/** Minigames waiting for this player, newest first. */
export function listPendingFor(campaignId: string, playerId: string): MinigameRow[] {
	return rows(
		and(
			eq(minigames.campaignId, campaignId),
			eq(minigames.toUserId, playerId),
			eq(minigames.status, 'pending')
		)
	);
}

/** Finished minigames whose result the GM has not dismissed yet. */
export function listUnseenResults(campaignId: string): MinigameRow[] {
	return rows(
		and(
			eq(minigames.campaignId, campaignId),
			inArray(minigames.status, ['success', 'failure']),
			isNull(minigames.seenAt)
		)
	);
}

/** One of this player's minigames, in any status; undefined when it is not theirs. */
export function getPlayerMinigame(
	campaignId: string,
	playerId: string,
	id: string
): MinigameRow | undefined {
	return rows(
		and(
			eq(minigames.campaignId, campaignId),
			eq(minigames.toUserId, playerId),
			eq(minigames.id, id)
		),
		1
	)[0];
}

/**
 * Stores the player's result. Only the player it was sent to can finish it, and only once: a
 * second submit, or one after the GM cancelled, changes nothing.
 */
export function finishMinigame(
	campaignId: string,
	playerId: string,
	id: string,
	result: MinigameResult
): Outcome<'minigame_missing'> {
	const changes = getDb()
		.update(minigames)
		.set({ status: result.outcome, score: result.score ?? null, finishedAt: new Date() })
		.where(
			and(
				eq(minigames.id, id),
				eq(minigames.campaignId, campaignId),
				eq(minigames.toUserId, playerId),
				eq(minigames.status, 'pending')
			)
		)
		.run().changes;
	if (changes === 0) return err('minigame_missing');
	notify(campaignId, playerId);
	return { ok: true };
}

/** Takes back a minigame the player has not finished yet. */
export function cancelMinigame(campaignId: string, id: string): Outcome<'minigame_missing'> {
	const game = getDb()
		.update(minigames)
		.set({ status: 'cancelled', finishedAt: new Date() })
		.where(
			and(
				eq(minigames.id, id),
				eq(minigames.campaignId, campaignId),
				eq(minigames.status, 'pending')
			)
		)
		.returning({ playerId: minigames.toUserId })
		.get();
	if (!game) return err('minigame_missing');
	notify(campaignId, game.playerId);
	return { ok: true };
}

/** Hides a result notice from the GM's screen. */
export function dismissMinigame(campaignId: string, id: string): Outcome<'minigame_missing'> {
	const game = getDb()
		.update(minigames)
		.set({ seenAt: new Date() })
		.where(and(eq(minigames.id, id), eq(minigames.campaignId, campaignId)))
		.returning({ playerId: minigames.toUserId })
		.get();
	if (!game) return err('minigame_missing');
	notify(campaignId, game.playerId);
	return { ok: true };
}
