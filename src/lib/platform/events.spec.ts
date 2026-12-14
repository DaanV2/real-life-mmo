import { describe, expect, it } from 'vitest';
import { shouldDeliver, type AppEvent, type Subscriber } from './events';

const event: AppEvent = { type: 'character.updated', campaignId: 'c1', userId: 'u1' };
const player = (userId: string, campaignId = 'c1'): Subscriber => ({
	userId,
	role: 'player',
	campaignId
});

describe('shouldDeliver', () => {
	it('sends a player only their own character', () => {
		expect(shouldDeliver(event, player('u1'), 'c1')).toBe(true);
		expect(shouldDeliver(event, player('u2'), 'c1')).toBe(false);
	});

	it('delivers trade updates to the participant they are emitted for', () => {
		const trade: AppEvent = { type: 'trade.updated', campaignId: 'c1', userId: 'u1' };
		expect(shouldDeliver(trade, player('u1'), 'c1')).toBe(true);
		expect(shouldDeliver(trade, player('u2'), 'c1')).toBe(false);
	});

	it('sends the GM everything in the active campaign', () => {
		const gm: Subscriber = { userId: 'gm', role: 'gm', campaignId: null };
		expect(shouldDeliver(event, gm, 'c1')).toBe(true);
	});

	it('sends the TV the whole party', () => {
		const tv: Subscriber = { userId: 'tv', role: 'display', campaignId: 'c1' };
		expect(shouldDeliver(event, tv, 'c1')).toBe(true);
	});

	it('sends scene changes to everyone in the campaign', () => {
		const scene: AppEvent = { type: 'scene.changed', campaignId: 'c1', userId: '' };
		expect(shouldDeliver(scene, player('u2'), 'c1')).toBe(true);
		expect(shouldDeliver(scene, player('u2', 'c0'), 'c1')).toBe(false);
		expect(shouldDeliver(scene, player('u2'), 'c2')).toBe(false);
	});

	it('sends initiative updates to everyone in the campaign', () => {
		const initiative: AppEvent = { type: 'initiative.updated', campaignId: 'c1', userId: '' };
		const tv: Subscriber = { userId: 'tv', role: 'display', campaignId: 'c1' };
		expect(shouldDeliver(initiative, player('u2'), 'c1')).toBe(true);
		expect(shouldDeliver(initiative, tv, 'c1')).toBe(true);
		expect(shouldDeliver(initiative, player('u2', 'c0'), 'c1')).toBe(false);
	});

	it('drops events of a campaign that is no longer active', () => {
		expect(shouldDeliver(event, player('u1'), 'c2')).toBe(false);
		const gm: Subscriber = { userId: 'gm', role: 'gm', campaignId: null };
		expect(shouldDeliver(event, gm, 'c2')).toBe(false);
	});

	it('drops events for players who joined from another campaign', () => {
		expect(shouldDeliver(event, player('u1', 'c0'), 'c1')).toBe(false);
	});

	describe('chat.message', () => {
		const chat: AppEvent = {
			type: 'chat.message',
			campaignId: 'c1',
			userId: 'bob',
			fromUserId: 'amy'
		};
		const gm: Subscriber = { userId: 'gm', role: 'gm', campaignId: null };

		it('goes to the recipient and the sender only', () => {
			expect(shouldDeliver(chat, player('bob'), 'c1')).toBe(true);
			expect(shouldDeliver(chat, player('amy'), 'c1')).toBe(true);
			expect(shouldDeliver(chat, player('eve'), 'c1')).toBe(false);
		});

		it('does not leak to the GM or the TV unless they are in the conversation', () => {
			expect(shouldDeliver(chat, gm, 'c1')).toBe(false);
			const tv: Subscriber = { userId: 'tv', role: 'display', campaignId: 'c1' };
			expect(shouldDeliver(chat, tv, 'c1')).toBe(false);
			expect(shouldDeliver({ ...chat, userId: 'gm' }, gm, 'c1')).toBe(true);
			expect(shouldDeliver({ ...chat, fromUserId: 'gm' }, gm, 'c1')).toBe(true);
		});

		it('drops messages of an inactive campaign', () => {
			expect(shouldDeliver(chat, player('bob'), 'c2')).toBe(false);
		});
	});

	describe('minigame.updated', () => {
		const game: AppEvent = { type: 'minigame.updated', campaignId: 'c1', userId: 'bob' };

		it('goes to the player it is about and the GM', () => {
			expect(shouldDeliver(game, player('bob'), 'c1')).toBe(true);
			expect(shouldDeliver(game, player('amy'), 'c1')).toBe(false);
			const gm: Subscriber = { userId: 'gm', role: 'gm', campaignId: null };
			expect(shouldDeliver(game, gm, 'c1')).toBe(true);
		});

		it('never reaches the TV', () => {
			const tv: Subscriber = { userId: 'tv', role: 'display', campaignId: 'c1' };
			expect(shouldDeliver(game, tv, 'c1')).toBe(false);
		});
	});
});
