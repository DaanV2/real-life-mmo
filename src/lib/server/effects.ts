import { and, asc, eq } from 'drizzle-orm';
import { getDb } from './db';
import { characterEffects, statusEffects } from './db/schema';
import { emit } from './events';

export interface ActiveEffect {
	id: string;
	name: string;
	description: string;
	roundsLeft: number | null;
}

export function listCharacterEffects(userId: string): ActiveEffect[] {
	return getDb()
		.select({
			id: characterEffects.id,
			name: statusEffects.name,
			description: statusEffects.description,
			roundsLeft: characterEffects.roundsLeft
		})
		.from(characterEffects)
		.innerJoin(statusEffects, eq(statusEffects.id, characterEffects.effectId))
		.where(eq(characterEffects.userId, userId))
		.orderBy(asc(characterEffects.createdAt), asc(statusEffects.name))
		.all();
}

/** Names already in the campaign's library, offered as suggestions when applying an effect. */
export function listEffectNames(campaignId: string): string[] {
	return getDb()
		.select({ name: statusEffects.name })
		.from(statusEffects)
		.where(eq(statusEffects.campaignId, campaignId))
		.orderBy(asc(statusEffects.name))
		.all()
		.map((row) => row.name);
}

/**
 * Puts an effect on a character. Effects are looked up by name in the campaign's library and
 * created on first use; a non-empty description updates the library entry.
 */
export function applyEffect(
	campaignId: string,
	userId: string,
	effect: { name: string; description: string; rounds: number | null }
): void {
	getDb().transaction((tx) => {
		const existing = tx
			.select()
			.from(statusEffects)
			.where(and(eq(statusEffects.campaignId, campaignId), eq(statusEffects.name, effect.name)))
			.get();
		let effectId = existing?.id;
		if (existing && effect.description && existing.description !== effect.description) {
			tx.update(statusEffects)
				.set({ description: effect.description })
				.where(eq(statusEffects.id, existing.id))
				.run();
		}
		effectId ??= tx
			.insert(statusEffects)
			.values({ campaignId, name: effect.name, description: effect.description })
			.returning({ id: statusEffects.id })
			.get().id;
		tx.insert(characterEffects).values({ userId, effectId, roundsLeft: effect.rounds }).run();
	});
	emit({ type: 'effect.applied', campaignId, userId });
}

/** Removes one effect from a character; false when it isn't theirs. */
export function removeEffect(
	campaignId: string,
	userId: string,
	characterEffectId: string
): boolean {
	const result = getDb()
		.delete(characterEffects)
		.where(and(eq(characterEffects.id, characterEffectId), eq(characterEffects.userId, userId)))
		.run();
	if (result.changes === 0) return false;
	emit({ type: 'effect.expired', campaignId, userId });
	return true;
}
