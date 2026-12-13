// Optional sound effects: tiny WebAudio blips, generated on the device (no files, no network).
// Off by default; the choice is remembered per device in localStorage.

import { SOUNDS, canPlayAgain, scheduleTones, type SoundName } from './feedback';
import { readSoundPref, writeSoundPref } from './sound-pref';

export const sound = $state({ enabled: false, ready: false });

let context: AudioContext | undefined;
const lastPlayed: Partial<Record<SoundName, number>> = {};

function storage(): Storage | undefined {
	try {
		return typeof localStorage === 'undefined' ? undefined : localStorage;
	} catch {
		return undefined;
	}
}

function audio(): AudioContext | undefined {
	try {
		const Ctor =
			globalThis.AudioContext ??
			(globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		context ??= Ctor ? new Ctor() : undefined;
		return context;
	} catch {
		return undefined;
	}
}

/** Reads the saved preference once per page. Browsers only; safe to call repeatedly. */
export function initSound(): void {
	if (sound.ready || typeof window === 'undefined') return;
	sound.ready = true;
	sound.enabled = readSoundPref(storage());
	// Autoplay rules: a context created before any tap stays suspended, so wake it on the first one.
	const wake = () =>
		void audio()
			?.resume()
			.catch(() => {});
	window.addEventListener('pointerdown', wake, { once: true });
	window.addEventListener('keydown', wake, { once: true });
}

export function play(name: SoundName): void {
	if (!sound.enabled) return;
	const now = Date.now();
	if (!canPlayAgain(lastPlayed[name], now)) return;
	lastPlayed[name] = now;
	try {
		const ctx = audio();
		if (!ctx) return;
		void ctx.resume().catch(() => {});
		const t0 = ctx.currentTime + 0.01;
		for (const tone of scheduleTones(SOUNDS[name])) {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = tone.wave;
			osc.frequency.value = tone.freq;
			// Quiet and with a short fade so the blips never click or startle.
			gain.gain.setValueAtTime(0.0001, t0 + tone.start);
			gain.gain.linearRampToValueAtTime(0.08, t0 + tone.start + 0.01);
			gain.gain.linearRampToValueAtTime(0.0001, t0 + tone.end);
			osc.connect(gain).connect(ctx.destination);
			osc.start(t0 + tone.start);
			osc.stop(t0 + tone.end + 0.02);
		}
	} catch {
		// No audio device or blocked: sound is a nicety, never an error.
	}
}

/** Called from the toggle button, which is the user gesture that lets audio start. */
export function setSoundEnabled(enabled: boolean): void {
	sound.enabled = enabled;
	writeSoundPref(storage(), enabled);
	if (enabled) play('toggle');
}
