import { eq } from 'drizzle-orm';
import type { CharacterSheet } from '#lib/character.ts';
import { getDb } from './db';
import { characters, type Character } from './db/schema';

export function getCharacter(userId: string): Character | undefined {
	return getDb().select().from(characters).where(eq(characters.userId, userId)).get();
}

/** Saves the wizard's sheet and marks the character as created. */
export function completeCharacter(userId: string, sheet: CharacterSheet): void {
	const values = {
		species: sheet.species,
		className: sheet.className,
		level: sheet.level,
		attributes: sheet.attributes,
		resources: sheet.resources,
		stats: sheet.stats,
		abilities: sheet.abilities,
		completedAt: new Date(),
		updatedAt: new Date()
	};
	getDb()
		.insert(characters)
		.values({ userId, ...values })
		.onConflictDoUpdate({ target: characters.userId, set: values })
		.run();
}

/** Sets the portrait file name; returns the previous one so the caller can delete it. */
export function setPortrait(userId: string, portrait: string): string | null {
	const db = getDb();
	return db.transaction((tx) => {
		const previous = tx
			.select({ portrait: characters.portrait })
			.from(characters)
			.where(eq(characters.userId, userId))
			.get();
		tx.insert(characters)
			.values({ userId, portrait })
			.onConflictDoUpdate({
				target: characters.userId,
				set: { portrait, updatedAt: new Date() }
			})
			.run();
		return previous?.portrait ?? null;
	});
}
