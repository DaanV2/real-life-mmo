import { m } from '#lib/paraglide/messages.js';
import type { LogData } from './initiative';

/** Translated text of one combat log row (rows store a kind and data, not text). */
export function formatLogEntry(kind: string, data: LogData): string {
	const name = String(data.name ?? '');
	switch (kind) {
		case 'started':
			return data.mode === 'spotlight'
				? m.combat_log_started_spotlight()
				: m.combat_log_started_ordered();
		case 'ended':
			return m.combat_log_ended({ rounds: Number(data.rounds ?? 1) });
		case 'round':
			return m.combat_log_round({ round: Number(data.round ?? 1) });
		case 'turn':
			return m.combat_log_turn({ name });
		case 'spotlight':
			return m.combat_log_spotlight({ name });
		case 'joined':
			return m.combat_log_joined({ name });
		case 'left':
			return m.combat_log_left({ name });
		case 'fear':
			return m.combat_log_fear({ before: Number(data.from ?? 0), after: Number(data.to ?? 0) });
		case 'effect_expired':
			return m.combat_log_effect_expired({ name, effect: String(data.effect ?? '') });
		default:
			return '';
	}
}
