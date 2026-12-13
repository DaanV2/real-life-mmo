// The per-device "sound effects" preference. Sound is OFF unless this device opted in. Browsers
// may block localStorage (private mode, blocked site data), so every access is guarded and the
// storage is passed in to keep this testable.

export const SOUND_STORAGE_KEY = 'rlmmo_sound';

export type PrefStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function parseSoundPref(raw: string | null | undefined): boolean {
	return raw === 'on';
}

export function readSoundPref(storage: PrefStorage | undefined): boolean {
	try {
		return parseSoundPref(storage?.getItem(SOUND_STORAGE_KEY));
	} catch {
		return false;
	}
}

export function writeSoundPref(storage: PrefStorage | undefined, enabled: boolean): void {
	try {
		storage?.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
	} catch {
		// Blocked storage: the choice just lasts until the page is closed.
	}
}
