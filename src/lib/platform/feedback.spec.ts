import { describe, expect, it } from 'vitest';
import {
	SOUNDS,
	SOUND_NAMES,
	canPlayAgain,
	createArrivalTracker,
	createChangeTracker,
	parseEventUserId,
	scheduleTones,
	soundForEvent
} from './feedback';

describe('soundForEvent', () => {
	it('maps shared events to sounds', () => {
		expect(soundForEvent('effect.applied', '', 'me')).toBe('effect_applied');
		expect(soundForEvent('effect.expired', 'x', 'me')).toBe('effect_expired');
		expect(soundForEvent('scene.changed', '', null)).toBe('scene');
	});

	it('only lets the chat recipient hear a message', () => {
		expect(soundForEvent('chat.message', 'me', 'me')).toBe('chat');
		expect(soundForEvent('chat.message', 'them', 'me')).toBeNull();
		expect(soundForEvent('chat.message', 'me', null)).toBeNull();
	});

	it('stays quiet for events that animate from page data instead', () => {
		expect(soundForEvent('character.updated', 'me', 'me')).toBeNull();
		expect(soundForEvent('initiative.updated', '', 'me')).toBeNull();
		expect(soundForEvent('trade.updated', 'me', 'me')).toBeNull();
		expect(soundForEvent('minigame.updated', 'me', 'me')).toBeNull();
	});
});

describe('createChangeTracker', () => {
	it('ignores the first value and reports later changes', () => {
		const changed = createChangeTracker<string | null>();
		expect(changed('a')).toBe(false);
		expect(changed('a')).toBe(false);
		expect(changed('b')).toBe(true);
		expect(changed(null)).toBe(true);
		expect(changed(null)).toBe(false);
	});
});

describe('scheduleTones', () => {
	it('plays tones back to back', () => {
		const [a, b] = scheduleTones([
			{ freq: 100, ms: 100 },
			{ freq: 200, ms: 50, wave: 'triangle' }
		]);
		expect(a).toMatchObject({ start: 0, end: 0.1, wave: 'square' });
		expect(b.start).toBeCloseTo(0.1);
		expect(b.end).toBeCloseTo(0.15);
		expect(b.wave).toBe('triangle');
	});

	it('defines a short, audible jingle for every sound', () => {
		for (const name of SOUND_NAMES) {
			const total = SOUNDS[name].reduce((sum, t) => sum + t.ms, 0);
			expect(total).toBeGreaterThan(0);
			expect(total).toBeLessThanOrEqual(600);
			for (const tone of SOUNDS[name]) expect(tone.freq).toBeGreaterThan(80);
		}
	});
});

describe('parseEventUserId', () => {
	it('reads the user id and tolerates junk', () => {
		expect(parseEventUserId('{"userId":"u1"}')).toBe('u1');
		expect(parseEventUserId('{}')).toBeUndefined();
		expect(parseEventUserId('nope')).toBeUndefined();
		expect(parseEventUserId('null')).toBeUndefined();
	});
});

describe('canPlayAgain', () => {
	it('throttles rapid repeats', () => {
		expect(canPlayAgain(undefined, 0)).toBe(true);
		expect(canPlayAgain(1000, 1100)).toBe(false);
		expect(canPlayAgain(1000, 1150)).toBe(true);
	});
});

describe('createArrivalTracker', () => {
	it('reports new ids after the first call, not removed or repeated ones', () => {
		const arrived = createArrivalTracker();
		expect(arrived(['a'])).toBe(false);
		expect(arrived(['a'])).toBe(false);
		expect(arrived(['a', 'b'])).toBe(true);
		expect(arrived(['b'])).toBe(false);
		expect(arrived([])).toBe(false);
		expect(arrived(['a'])).toBe(false);
		expect(arrived(['c'])).toBe(true);
	});
});
