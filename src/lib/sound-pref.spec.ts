import { describe, expect, it } from 'vitest';
import { SOUND_STORAGE_KEY, parseSoundPref, readSoundPref, writeSoundPref } from './sound-pref';

function memory() {
	const data = new Map<string, string>();
	return {
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => void data.set(k, v)
	};
}

const blocked = {
	getItem: (): string | null => {
		throw new Error('blocked');
	},
	setItem: (): void => {
		throw new Error('blocked');
	}
};

describe('sound preference', () => {
	it('is off by default and for unknown values', () => {
		expect(parseSoundPref(null)).toBe(false);
		expect(parseSoundPref(undefined)).toBe(false);
		expect(parseSoundPref('yes')).toBe(false);
		expect(readSoundPref(memory())).toBe(false);
		expect(readSoundPref(undefined)).toBe(false);
	});

	it('round-trips through storage', () => {
		const storage = memory();
		writeSoundPref(storage, true);
		expect(storage.getItem(SOUND_STORAGE_KEY)).toBe('on');
		expect(readSoundPref(storage)).toBe(true);
		writeSoundPref(storage, false);
		expect(readSoundPref(storage)).toBe(false);
	});

	it('survives blocked storage', () => {
		expect(readSoundPref(blocked)).toBe(false);
		expect(() => writeSoundPref(blocked, true)).not.toThrow();
	});
});
