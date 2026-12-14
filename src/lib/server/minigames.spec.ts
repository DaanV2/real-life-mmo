import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MinigameParams } from '#lib/domain/minigame/minigame.ts';
import * as schema from './db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('./db', () => ({ getDb: () => holder.db }));
const emit = vi.hoisted(() => vi.fn());
vi.mock('./events', () => ({ emit }));

import {
	cancelMinigame,
	dismissMinigame,
	finishMinigame,
	getPlayerMinigame,
	listMinigames,
	listPendingFor,
	listUnseenResults,
	sendMinigame
} from './minigames';

const { campaigns, users } = schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let otherCampaignId: string;
let gm: string;
let alice: string;
let bob: string;
let stranger: string;

const params: MinigameParams = { difficulty: 'normal', timeLimit: 0, picks: 3 };

const addCampaign = (name: string) =>
	db.insert(campaigns).values({ name, templateId: 'dnd5e', inviteCode: name }).returning().get().id;

function addUser(name: string, role: schema.Role, campaign: string | null): string {
	const id = crypto.randomUUID();
	db.insert(users)
		.values({
			id,
			username: name,
			displayName: name,
			passwordHash: 'x',
			role,
			campaignId: campaign
		})
		.run();
	return id;
}

/** Sends a lockpick game to `player` and returns its id. */
function send(player = alice): string {
	expect(sendMinigame(campaignId, gm, player, 'lockpick', params)).toEqual({ ok: true });
	return listMinigames(campaignId)[0].id;
}

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;
	emit.mockClear();

	campaignId = addCampaign('main');
	otherCampaignId = addCampaign('other');
	gm = addUser('gm', 'gm', null);
	alice = addUser('Alice', 'player', campaignId);
	bob = addUser('Bob', 'player', campaignId);
	stranger = addUser('Stranger', 'player', otherCampaignId);
});

describe('sendMinigame', () => {
	it('stores a waiting game with a seed and tells the player', () => {
		const id = send();
		const game = getPlayerMinigame(campaignId, alice, id);
		expect(game).toMatchObject({
			kind: 'lockpick',
			params,
			status: 'pending',
			playerName: 'Alice'
		});
		expect(Number.isInteger(game?.seed)).toBe(true);
		expect(emit).toHaveBeenCalledWith({ type: 'minigame.updated', campaignId, userId: alice });
		expect(listPendingFor(campaignId, alice).map((g) => g.id)).toEqual([id]);
		expect(listPendingFor(campaignId, bob)).toEqual([]);
	});

	it('only sends to players of the campaign', () => {
		for (const target of [stranger, gm, 'nobody']) {
			expect(sendMinigame(campaignId, gm, target, 'lockpick', params)).toEqual({
				ok: false,
				error: 'minigame_player'
			});
		}
		expect(listMinigames(campaignId)).toEqual([]);
		expect(emit).not.toHaveBeenCalled();
	});
});

describe('getPlayerMinigame', () => {
	it('shows a game only to the player it was sent to', () => {
		const id = send();
		expect(getPlayerMinigame(campaignId, bob, id)).toBeUndefined();
		expect(getPlayerMinigame(otherCampaignId, alice, id)).toBeUndefined();
	});
});

describe('finishMinigame', () => {
	it('stores the result once and shows it to the GM', () => {
		const id = send();
		emit.mockClear();
		expect(finishMinigame(campaignId, alice, id, { outcome: 'success', score: 2 })).toEqual({
			ok: true
		});
		expect(getPlayerMinigame(campaignId, alice, id)).toMatchObject({
			status: 'success',
			score: 2
		});
		expect(emit).toHaveBeenCalledWith({ type: 'minigame.updated', campaignId, userId: alice });
		expect(listPendingFor(campaignId, alice)).toEqual([]);
		expect(listUnseenResults(campaignId).map((g) => g.id)).toEqual([id]);

		// A second submit (double tap, second tab) changes nothing.
		expect(finishMinigame(campaignId, alice, id, { outcome: 'failure' })).toEqual({
			ok: false,
			error: 'minigame_missing'
		});
		expect(getPlayerMinigame(campaignId, alice, id)?.status).toBe('success');
	});

	it('refuses another player, and a game the GM took back', () => {
		const id = send();
		expect(finishMinigame(campaignId, bob, id, { outcome: 'success' }).ok).toBe(false);
		expect(cancelMinigame(campaignId, id)).toEqual({ ok: true });
		expect(finishMinigame(campaignId, alice, id, { outcome: 'success' }).ok).toBe(false);
		expect(getPlayerMinigame(campaignId, alice, id)?.status).toBe('cancelled');
		expect(listUnseenResults(campaignId)).toEqual([]);
	});
});

describe('cancelMinigame', () => {
	it('only takes back waiting games of the campaign', () => {
		const id = send();
		expect(cancelMinigame(otherCampaignId, id).ok).toBe(false);
		finishMinigame(campaignId, alice, id, { outcome: 'failure' });
		expect(cancelMinigame(campaignId, id)).toEqual({ ok: false, error: 'minigame_missing' });
		expect(getPlayerMinigame(campaignId, alice, id)?.status).toBe('failure');
	});
});

describe('dismissMinigame', () => {
	it('hides a result from the GM’s notices but keeps it in the list', () => {
		const id = send();
		finishMinigame(campaignId, alice, id, { outcome: 'failure' });
		expect(dismissMinigame(campaignId, id)).toEqual({ ok: true });
		expect(listUnseenResults(campaignId)).toEqual([]);
		expect(listMinigames(campaignId)[0]).toMatchObject({ id, seen: true, status: 'failure' });
		expect(dismissMinigame(otherCampaignId, id).ok).toBe(false);
	});
});

it('removes a player’s games with the player', () => {
	send(bob);
	db.delete(users).run();
	expect(listMinigames(campaignId)).toEqual([]);
});
