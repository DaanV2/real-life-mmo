import type { ModifierMode, ProficiencyMode } from './types';

/** Roll modifier for an attribute value, or null when the template shows none. */
export function attributeModifier(mode: ModifierMode, value: number): number | null {
	switch (mode) {
		case 'dnd':
			// Math.floor (not trunc): a score of 9 is -1, not 0.
			return Math.floor((value - 10) / 2);
		case 'flat':
			return value;
		case 'none':
			return null;
	}
}

/** Proficiency bonus for a level, or null when the template has none. */
export function proficiencyBonus(mode: ProficiencyMode, level: number): number | null {
	if (mode === 'none') return null;
	const clamped = Math.min(20, Math.max(1, Math.floor(level)));
	return 2 + Math.floor((clamped - 1) / 4);
}

/** Formats a modifier with an explicit sign: +2, 0, -1. */
export function formatModifier(modifier: number): string {
	return modifier > 0 ? `+${modifier}` : String(modifier);
}
