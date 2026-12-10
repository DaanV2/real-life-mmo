import { and, asc, eq } from 'drizzle-orm';
import { getDb } from './db';
import { characterEffects, statusEffects } from './db/schema';
import { emit } from './events';
import { uploadUrl } from './uploads';

export interface ActiveEffect {
	id: string;
	name: string;
	description: string;
	roundsLeft: number | null;
	/** URL of the effect's icon from the library, or null (a letter is shown instead). */
	icon: string | null;
}

export interface LibraryEffect {
	id: string;
	name: string;
	icon: string | null;
}

export function listEffectLibrary(campaignId: string): LibraryEffect[] {
	return getDb()
		.select({ id: statusEffects.id, name: statusEffects.name, icon: statusEffects.icon })
		.from(statusEffects)
		.where(eq(statusEffects.campaignId, campaignId))
		.orderBy(asc(statusEffects.name))
		.all()
		.map((row) => ({ ...row, icon: row.icon ? uploadUrl('status-icons', row.icon) : null }));
}

/** Sets (or clears, with null) the icon of a library effect. False when it isn't in the campaign. */
export function setEffectIcon(campaignId: string, effectId: string, icon: string | null): boolean {
	const result = getDb()
		.update(statusEffects)
		.set({ icon })
		.where(and(eq(statusEffects.id, effectId), eq(statusEffects.campaignId, campaignId)))
		.run();
	if (result.changes > 0) emit({ type: 'effect.applied', campaignId, userId: '' });
	return result.changes > 0;
}

/** Clears a deleted icon file from every effect that used it. */
export function clearEffectIcon(icon: string): void {
	getDb().update(statusEffects).set({ icon: null }).where(eq(statusEffects.icon, icon)).run();
}

export function listCharacterEffects(userId: string): ActiveEffect[] {
	return getDb()
		.select({
			id: characterEffects.id,
			name: statusEffects.name,
			description: statusEffects.description,
			roundsLeft: characterEffects.roundsLeft,
			icon: statusEffects.icon
		})
		.from(characterEffects)
		.innerJoin(statusEffects, eq(statusEffects.id, characterEffects.effectId))
		.where(eq(characterEffects.userId, userId))
		.orderBy(asc(characterEffects.createdAt), asc(statusEffects.name))
		.all()
		.map((row) => ({ ...row, icon: row.icon ? uploadUrl('status-icons', row.icon) : null }));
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
 * created on first use; a non-empty description updates the library entry unless `byPlayer` is
 * set: players describe new effects but never overwrite the GM's text.
 */
export function applyEffect(
	campaignId: string,
	userId: string,
	effect: { name: string; description: string; rounds: number | null },
	byPlayer = false
): void {
	getDb().transaction((tx) => {
		const existing = tx
			.select()
			.from(statusEffects)
			.where(and(eq(statusEffects.campaignId, campaignId), eq(statusEffects.name, effect.name)))
			.get();
		let effectId = existing?.id;
		if (
			existing &&
			!byPlayer &&
			effect.description &&
			existing.description !== effect.description
		) {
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
