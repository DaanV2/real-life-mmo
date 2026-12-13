import { and, asc, eq } from 'drizzle-orm';
import { adjustResource, type CharacterSheet } from '#lib/domain/character/character.ts';
import { getDb } from './db';
import { characters, users, type Character } from './db/schema';
import { emit } from './events';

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

export interface CharacterListing {
	userId: string;
	name: string;
	species: string;
	className: string;
	level: number;
	completed: boolean;
}

/** Players of a campaign with their sheet summary, for the GM's character list. */
export function listCampaignCharacters(campaignId: string): CharacterListing[] {
	return getDb()
		.select({
			userId: users.id,
			name: users.displayName,
			species: characters.species,
			className: characters.className,
			level: characters.level,
			completedAt: characters.completedAt
		})
		.from(users)
		.leftJoin(characters, eq(characters.userId, users.id))
		.where(and(eq(users.campaignId, campaignId), eq(users.role, 'player')))
		.orderBy(asc(users.displayName))
		.all()
		.map(({ completedAt, ...row }) => ({
			...row,
			species: row.species ?? '',
			className: row.className ?? '',
			level: row.level ?? 1,
			completed: completedAt !== null && completedAt !== undefined
		}));
}

/** A finished player character in the given campaign, or undefined (GM edit target check). */
export function findEditableCharacter(campaignId: string, userId: string) {
	const user = getDb()
		.select()
		.from(users)
		.where(and(eq(users.id, userId), eq(users.campaignId, campaignId), eq(users.role, 'player')))
		.get();
	const character = user ? getCharacter(user.id) : undefined;
	return user && character?.completedAt ? { user, character } : undefined;
}

/** Saves a GM edit of the whole sheet. */
export function updateCharacterSheet(campaignId: string, userId: string, sheet: CharacterSheet) {
	getDb()
		.update(characters)
		.set({
			species: sheet.species,
			className: sheet.className,
			level: sheet.level,
			attributes: sheet.attributes,
			resources: sheet.resources,
			stats: sheet.stats,
			updatedAt: new Date()
		})
		.where(eq(characters.userId, userId))
		.run();
	emit({ type: 'character.updated', campaignId, userId });
}

/** +/- on one resource, read and written in one transaction so quick taps don't lose updates. */
export function adjustCharacterResource(
	campaignId: string,
	userId: string,
	key: string,
	delta: number
): boolean {
	const changed = getDb().transaction((tx) => {
		const row = tx.select().from(characters).where(eq(characters.userId, userId)).get();
		const current = row?.resources[key];
		if (!row || !current) return false;
		tx.update(characters)
			.set({
				resources: { ...row.resources, [key]: adjustResource(current, delta) },
				updatedAt: new Date()
			})
			.where(eq(characters.userId, userId))
			.run();
		return true;
	});
	if (changed) emit({ type: 'character.updated', campaignId, userId });
	return changed;
}
