import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { asc, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FEAR_MAX, LOG_KEEP } from '#lib/domain/combat/initiative.ts';
import * as schema from '../db/schema';

// An in-memory database with the real migrations stands in for `getDb()`.
const holder: { db: unknown } = vi.hoisted(() => ({ db: undefined }));
vi.mock('../db', () => ({ getDb: () => holder.db }));
const emit = vi.hoisted(() => vi.fn());
vi.mock('../events', () => ({ emit }));

// Imported through the old path so the re-export is covered too.
import {
	addCombatant,
	adjustFear,
	advanceRound,
	advanceTurn,
	endEncounter,
	getCombatState,
	giveSpotlight,
	listAddableCharacters,
	moveCombatant,
	removeCombatant,
	setInitiative,
	spotlightNextInQueue,
	startEncounter,
	toggleQueued
} from '../combat.ts';

const { campaigns, characterEffects, characters, combatants, combatLog, statusEffects, users } =
	schema;

let db: ReturnType<typeof drizzle<typeof schema>>;
let campaignId: string;
let otherCampaignId: string;
let alice: string;
let bob: string;
let carol: string;
let zed: string;

function addCampaign(inviteCode: string): string {
	return db
		.insert(campaigns)
		.values({ name: inviteCode, templateId: 'dnd5e', inviteCode })
		.returning()
		.get().id;
}

function addPlayer(campaign: string, name: string, completed = true): string {
	const id = crypto.randomUUID();
	db.insert(users)
		.values({ id, username: name, displayName: name, passwordHash: 'x', campaignId: campaign })
		.run();
	db.insert(characters)
		.values({ userId: id, completedAt: completed ? new Date() : null })
		.run();
	return id;
}

function addEffect(userId: string, campaign: string, name: string, rounds: number | null): string {
	const effectId = db
		.insert(statusEffects)
		.values({ campaignId: campaign, name })
		.returning()
		.get().id;
	return db
		.insert(characterEffects)
		.values({ userId, effectId, roundsLeft: rounds })
		.returning()
		.get().id;
}

/** `null` is an open-ended effect, `undefined` one that is gone. */
const roundsLeft = (id: string) =>
	db.select().from(characterEffects).where(eq(characterEffects.id, id)).get()?.roundsLeft;

const state = (campaign = campaignId) => getCombatState(campaign);
const names = (campaign = campaignId) => state(campaign).combatants.map((c) => c.name);
const idOf = (name: string, campaign = campaignId) =>
	state(campaign).combatants.find((c) => c.name === name)!.id;
const activeName = () => {
	const { activeCombatantId, combatants: list } = state();
	return list.find((c) => c.id === activeCombatantId)?.name ?? null;
};
/** Log lines oldest first, as [kind, data]. */
const logLines = (campaign = campaignId) =>
	db
		.select()
		.from(combatLog)
		.where(eq(combatLog.campaignId, campaign))
		.orderBy(asc(combatLog.id))
		.all()
		.map((row) => [row.kind, row.data]);
const updated = (campaign = campaignId) => ({
	type: 'initiative.updated',
	campaignId: campaign,
	userId: ''
});
const emitted = (): unknown[] => emit.mock.calls.map(([event]: unknown[]) => event);

beforeEach(() => {
	const sqlite = new Database(':memory:');
	sqlite.pragma('foreign_keys = ON');
	db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: './drizzle' });
	holder.db = db;

	campaignId = addCampaign('ABC');
	otherCampaignId = addCampaign('XYZ');
	// Inserted out of order: the party is sorted by display name.
	carol = addPlayer(campaignId, 'carol');
	alice = addPlayer(campaignId, 'alice');
	bob = addPlayer(campaignId, 'bob');
	zed = addPlayer(otherCampaignId, 'zed');
	emit.mockClear();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('starting and ending an encounter', () => {
	it('reports an idle state before any fight', () => {
		expect(state()).toEqual({
			active: false,
			mode: null,
			round: 1,
			activeCombatantId: null,
			fear: 0,
			combatants: [],
			log: []
		});
	});

	it('puts every finished character of the campaign in the fight, by name', () => {
		addPlayer(campaignId, 'dave', false);
		startEncounter(campaignId, 'ordered');

		expect(state()).toMatchObject({
			active: true,
			mode: 'ordered',
			round: 1,
			activeCombatantId: null
		});
		expect(names()).toEqual(['alice', 'bob', 'carol']);
		expect(logLines()).toEqual([['started', { mode: 'ordered' }]]);
		expect(emitted()).toEqual([updated()]);
	});

	it('replaces a running fight', () => {
		startEncounter(campaignId, 'ordered');
		addCombatant(campaignId, { npcName: 'Goblin' }, 5);
		advanceTurn(campaignId);
		startEncounter(campaignId, 'spotlight');

		expect(state()).toMatchObject({ mode: 'spotlight', round: 1, activeCombatantId: null });
		expect(names()).toEqual(['alice', 'bob', 'carol']);
		expect(db.select().from(combatants).all()).toHaveLength(3);
		expect(logLines().map(([kind]) => kind)).not.toContain('ended');
	});

	it('ends a running fight once', () => {
		startEncounter(campaignId, 'spotlight');
		advanceRound(campaignId);
		emit.mockClear();

		expect(endEncounter(campaignId)).toBe(true);
		expect(state()).toMatchObject({ active: false, mode: null, round: 1, combatants: [] });
		expect(db.select().from(combatants).all()).toEqual([]);
		expect(logLines().at(-1)).toEqual(['ended', { rounds: 2 }]);
		expect(emitted()).toEqual([updated()]);

		emit.mockClear();
		expect(endEncounter(campaignId)).toBe(false);
		expect(emit).not.toHaveBeenCalled();
	});

	it('refuses every fight action when nothing is running', () => {
		expect([
			endEncounter(campaignId),
			addCombatant(campaignId, { npcName: 'Goblin' }, 1),
			removeCombatant(campaignId, 'x'),
			setInitiative(campaignId, 'x', 1),
			moveCombatant(campaignId, 'x', 1),
			advanceTurn(campaignId),
			advanceRound(campaignId),
			giveSpotlight(campaignId, 'x'),
			spotlightNextInQueue(campaignId),
			toggleQueued(campaignId, alice),
			adjustFear(campaignId, 1)
		]).not.toContain(true);
		expect(emit).not.toHaveBeenCalled();
		expect(logLines()).toEqual([]);
	});
});

describe('combatants and turn order', () => {
	beforeEach(() => {
		startEncounter(campaignId, 'ordered');
		emit.mockClear();
	});

	it('sorts a new combatant in by initiative', () => {
		expect(addCombatant(campaignId, { npcName: 'Goblin' }, 10)).toBe(true);
		expect(addCombatant(campaignId, { npcName: 'Slug' }, -1)).toBe(true);

		expect(names()).toEqual(['Goblin', 'alice', 'bob', 'carol', 'Slug']);
		expect(logLines().at(-1)).toEqual(['joined', { name: 'Slug' }]);
		expect(emitted()).toEqual([updated(), updated()]);
	});

	it('re-sorts on a new initiative, keeping manual order between ties, without logging', () => {
		const before = logLines();
		expect(setInitiative(campaignId, idOf('carol'), 7)).toBe(true);
		expect(names()).toEqual(['carol', 'alice', 'bob']);
		expect(setInitiative(campaignId, idOf('bob'), 7)).toBe(true);
		expect(names()).toEqual(['carol', 'bob', 'alice']);
		expect(logLines()).toEqual(before);
		expect(emitted()).toEqual([updated(), updated()]);
	});

	it('moves a combatant one step and stays put at the ends', () => {
		expect(moveCombatant(campaignId, idOf('bob'), -1)).toBe(true);
		expect(names()).toEqual(['bob', 'alice', 'carol']);
		expect(moveCombatant(campaignId, idOf('bob'), -1)).toBe(true);
		expect(names()).toEqual(['bob', 'alice', 'carol']);
		expect(moveCombatant(campaignId, idOf('carol'), 1)).toBe(true);
		expect(names()).toEqual(['bob', 'alice', 'carol']);
		expect(moveCombatant(campaignId, 'nobody', 1)).toBe(false);
	});

	it('lists and adds back only characters that are not in the fight', () => {
		expect(listAddableCharacters(campaignId)).toEqual([]);
		expect(addCombatant(campaignId, { userId: alice }, 3)).toBe(false);
		expect(removeCombatant(campaignId, idOf('alice'))).toBe(true);
		expect(logLines().at(-1)).toEqual(['left', { name: 'alice' }]);
		expect(listAddableCharacters(campaignId)).toEqual([{ userId: alice, name: 'alice' }]);

		expect(addCombatant(campaignId, { userId: alice }, 3)).toBe(true);
		expect(names()).toEqual(['alice', 'bob', 'carol']);
		expect(logLines().at(-1)).toEqual(['joined', { name: 'alice' }]);
	});

	it('does not add an unfinished character', () => {
		const dave = addPlayer(campaignId, 'dave', false);
		expect(addCombatant(campaignId, { userId: dave }, 3)).toBe(false);
		expect(emit).not.toHaveBeenCalled();
	});

	it('passes the turn on when the active combatant is removed', () => {
		advanceTurn(campaignId);
		advanceTurn(campaignId);
		expect(activeName()).toBe('bob');

		removeCombatant(campaignId, idOf('bob'));
		expect(activeName()).toBe('carol');
	});

	it('hands the turn back one place, in the same round, when the active last one leaves', () => {
		advanceTurn(campaignId);
		advanceTurn(campaignId);
		advanceTurn(campaignId);
		removeCombatant(campaignId, idOf('carol'));

		expect(activeName()).toBe('bob');
		expect(state().round).toBe(1);
	});
});

describe('turns, rounds and effects', () => {
	beforeEach(() => {
		startEncounter(campaignId, 'ordered');
		emit.mockClear();
	});

	it('walks the order and starts a new round after the last one', () => {
		const seen: Array<[string | null, number]> = [];
		for (let i = 0; i < 4; i++) {
			expect(advanceTurn(campaignId)).toBe(true);
			seen.push([activeName(), state().round]);
		}
		expect(seen).toEqual([
			['alice', 1],
			['bob', 1],
			['carol', 1],
			['alice', 2]
		]);
		expect(logLines().slice(-2)).toEqual([
			['round', { round: 2 }],
			['turn', { name: 'alice' }]
		]);
	});

	it('refuses an empty order', () => {
		for (const combatant of state().combatants) removeCombatant(campaignId, combatant.id);
		expect(advanceTurn(campaignId)).toBe(false);
	});

	it('counts effects down only when the round wraps, and expires them at zero', () => {
		const lasting = addEffect(alice, campaignId, 'Blessed', 3);
		const fading = addEffect(bob, campaignId, 'Stunned', 1);
		const open = addEffect(carol, campaignId, 'Cursed', null);
		const elsewhere = addEffect(zed, otherCampaignId, 'Poisoned', 1);

		advanceTurn(campaignId);
		advanceTurn(campaignId);
		advanceTurn(campaignId);
		expect([roundsLeft(lasting), roundsLeft(fading)]).toEqual([3, 1]);

		emit.mockClear();
		advanceTurn(campaignId);

		expect(roundsLeft(lasting)).toBe(2);
		expect(roundsLeft(fading)).toBeUndefined();
		expect(roundsLeft(open)).toBeNull();
		expect(roundsLeft(elsewhere)).toBe(1);
		expect(logLines()).toContainEqual(['effect_expired', { name: 'bob', effect: 'Stunned' }]);
		expect(emitted()).toEqual([
			{ type: 'character.updated', campaignId, userId: alice },
			{ type: 'character.updated', campaignId, userId: bob },
			{ type: 'effect.expired', campaignId, userId: bob },
			updated()
		]);
	});

	it('leaves effects of characters who are not in the fight alone', () => {
		const effect = addEffect(alice, campaignId, 'Stunned', 1);
		removeCombatant(campaignId, idOf('alice'));
		for (let i = 0; i < 3; i++) advanceTurn(campaignId);
		expect(state().round).toBe(2);
		expect(roundsLeft(effect)).toBe(1);
	});

	it('only closes rounds by hand in spotlight mode, and only passes turns in ordered mode', () => {
		expect(advanceRound(campaignId)).toBe(false);
		startEncounter(campaignId, 'spotlight');
		emit.mockClear();
		expect(advanceTurn(campaignId)).toBe(false);
		expect(emit).not.toHaveBeenCalled();
	});
});

describe('spotlight and queue', () => {
	beforeEach(() => {
		startEncounter(campaignId, 'spotlight');
		emit.mockClear();
	});

	const queuedAt = (name: string) => state().combatants.find((c) => c.name === name)!.queuedAt;

	it('raises and lowers a hand', () => {
		vi.spyOn(Date, 'now').mockReturnValue(1000);
		expect(toggleQueued(campaignId, bob)).toBe(true);
		expect(queuedAt('bob')).toBe(1000);
		expect(toggleQueued(campaignId, bob)).toBe(true);
		expect(queuedAt('bob')).toBeNull();
		expect(emitted()).toEqual([updated(), updated()]);
	});

	it('gives the spotlight to the oldest raised hand and lowers it', () => {
		vi.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(2000);
		toggleQueued(campaignId, carol);
		toggleQueued(campaignId, alice);

		expect(spotlightNextInQueue(campaignId)).toBe(true);
		expect(activeName()).toBe('carol');
		expect(queuedAt('carol')).toBeNull();
		expect(queuedAt('alice')).toBe(2000);
		expect(logLines().at(-1)).toEqual(['spotlight', { name: 'carol' }]);

		expect(spotlightNextInQueue(campaignId)).toBe(true);
		expect(activeName()).toBe('alice');
		expect(spotlightNextInQueue(campaignId)).toBe(false);
	});

	it('closes the round: nobody holds the spotlight, effects tick, hands stay up', () => {
		const effect = addEffect(alice, campaignId, 'Blessed', 2);
		giveSpotlight(campaignId, idOf('bob'));
		vi.spyOn(Date, 'now').mockReturnValue(1000);
		toggleQueued(campaignId, carol);
		emit.mockClear();

		expect(advanceRound(campaignId)).toBe(true);
		expect(state()).toMatchObject({ round: 2, activeCombatantId: null });
		expect(queuedAt('carol')).toBe(1000);
		expect(roundsLeft(effect)).toBe(1);
		expect(logLines().at(-1)).toEqual(['round', { round: 2 }]);
		expect(emitted()).toEqual([
			{ type: 'character.updated', campaignId, userId: alice },
			updated()
		]);
	});

	it('is not available in ordered mode', () => {
		startEncounter(campaignId, 'ordered');
		emit.mockClear();
		expect(toggleQueued(campaignId, alice)).toBe(false);
		expect(giveSpotlight(campaignId, idOf('alice'))).toBe(false);
		expect(spotlightNextInQueue(campaignId)).toBe(false);
		expect(emit).not.toHaveBeenCalled();
	});
});

describe('fear', () => {
	beforeEach(() => {
		startEncounter(campaignId, 'spotlight');
		emit.mockClear();
	});

	it('stays between zero and the maximum', () => {
		expect(adjustFear(campaignId, 100)).toBe(true);
		expect(state().fear).toBe(FEAR_MAX);
		expect(adjustFear(campaignId, -100)).toBe(true);
		expect(state().fear).toBe(0);
		expect(logLines().slice(-2)).toEqual([
			['fear', { from: 0, to: FEAR_MAX }],
			['fear', { from: FEAR_MAX, to: 0 }]
		]);
	});

	it('succeeds and still announces, without logging, when the value does not change', () => {
		const before = logLines();
		expect(adjustFear(campaignId, -1)).toBe(true);
		expect(logLines()).toEqual(before);
		expect(emitted()).toEqual([updated()]);
	});

	it('carries over after a fight ends and into the next one', () => {
		adjustFear(campaignId, 4);
		endEncounter(campaignId);
		expect(state().fear).toBe(4);
		startEncounter(campaignId, 'ordered');
		expect(state().fear).toBe(4);
	});
});

describe('combat log', () => {
	it('keeps only the newest rows per campaign and shows the latest 40 first', () => {
		startEncounter(otherCampaignId, 'spotlight');
		startEncounter(campaignId, 'spotlight');
		for (let i = 0; i < LOG_KEEP + 5; i++) adjustFear(campaignId, i % 2 === 0 ? 1 : -1);

		expect(logLines()).toHaveLength(LOG_KEEP);
		expect(logLines()[0][0]).toBe('fear');
		expect(logLines(otherCampaignId)).toEqual([['started', { mode: 'spotlight' }]]);
		const shown = state().log;
		expect(shown).toHaveLength(40);
		expect(shown[0].id).toBeGreaterThan(shown[1].id);
	});
});

describe('campaign isolation', () => {
	it('cannot touch another campaign through its combatant or user ids', () => {
		startEncounter(campaignId, 'spotlight');
		startEncounter(otherCampaignId, 'spotlight');
		const target = idOf('bob');
		const before = state();
		emit.mockClear();

		expect([
			removeCombatant(otherCampaignId, target),
			setInitiative(otherCampaignId, target, 50),
			moveCombatant(otherCampaignId, target, -1),
			giveSpotlight(otherCampaignId, target),
			toggleQueued(otherCampaignId, bob),
			addCombatant(otherCampaignId, { userId: bob }, 1)
		]).not.toContain(true);
		expect(state()).toEqual(before);
		expect(emit).not.toHaveBeenCalled();
	});

	it('keeps fights, fear and endings separate', () => {
		startEncounter(campaignId, 'ordered');
		startEncounter(otherCampaignId, 'spotlight');
		const before = state(otherCampaignId);

		addCombatant(campaignId, { npcName: 'Goblin' }, 9);
		advanceTurn(campaignId);
		adjustFear(campaignId, 3);
		endEncounter(campaignId);

		expect(state(otherCampaignId)).toEqual(before);
		expect(names(otherCampaignId)).toEqual(['zed']);
		expect(listAddableCharacters(otherCampaignId)).toEqual([]);
	});
});
