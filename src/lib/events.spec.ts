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

	it('drops events of a campaign that is no longer active', () => {
		expect(shouldDeliver(event, player('u1'), 'c2')).toBe(false);
		const gm: Subscriber = { userId: 'gm', role: 'gm', campaignId: null };
		expect(shouldDeliver(event, gm, 'c2')).toBe(false);
	});

	it('drops events for players who joined from another campaign', () => {
		expect(shouldDeliver(event, player('u1', 'c0'), 'c1')).toBe(false);
	});
});
