import { describe, expect, it } from 'vitest';
import type { Campaign } from './db/schema';
import type { SessionUser } from './auth';
import { formFail, requireCampaign, requireGm, requirePlayer } from './actions';

const campaign = { id: 'c1' } as Campaign;
const user = (role: SessionUser['role']) => ({ id: 'u1', role }) as SessionUser;

const statusOf = (run: () => unknown) => {
	try {
		run();
	} catch (thrown) {
		return (thrown as { status: number }).status;
	}
	return null;
};

describe('requireCampaign', () => {
	it('returns the campaign', () => {
		expect(requireCampaign({ user: null, campaign })).toBe(campaign);
	});
	it('404s without one', () => {
		expect(statusOf(() => requireCampaign({ user: null, campaign: null }))).toBe(404);
	});
});

describe('requireGm', () => {
	it('returns the GM', () => {
		const gm = user('gm');
		expect(requireGm({ user: gm, campaign: null })).toBe(gm);
	});
	it('403s for players, displays and anonymous requests', () => {
		for (const u of [user('player'), user('display'), null]) {
			expect(statusOf(() => requireGm({ user: u, campaign }))).toBe(403);
		}
	});
});

describe('requirePlayer', () => {
	it('returns the player and campaign', () => {
		const player = user('player');
		expect(requirePlayer({ user: player, campaign })).toEqual({ user: player, campaign });
	});
	it('403s for other roles and without a campaign', () => {
		expect(statusOf(() => requirePlayer({ user: user('gm'), campaign }))).toBe(403);
		expect(statusOf(() => requirePlayer({ user: user('player'), campaign: null }))).toBe(403);
		expect(statusOf(() => requirePlayer({ user: null, campaign }))).toBe(403);
	});
});

describe('formFail', () => {
	it('defaults to 400 and adds the error code to the echoed fields', () => {
		const failure = formFail('quantity', { action: 'offer' });
		expect(failure.status).toBe(400);
		expect(failure.data).toEqual({ action: 'offer', error: 'quantity' });
	});
	it('takes a status and works without fields', () => {
		const failure = formFail('scene_missing', undefined, 404);
		expect(failure.status).toBe(404);
		expect(failure.data).toEqual({ error: 'scene_missing' });
	});
});
