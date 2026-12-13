import { and, asc, eq, isNotNull } from 'drizzle-orm';
import type { Resource } from '#lib/domain/character/character.ts';
import { getDb } from './db';
import { characters, users } from './db/schema';
import { listEquipped, type EquippedItem } from './items';
import { listCharacterEffects, type ActiveEffect } from './effects';
import { uploadUrl } from './uploads';

export interface PartyMember {
	userId: string;
	name: string;
	portrait: string | null;
	species: string;
	className: string;
	level: number;
	resources: Record<string, Resource>;
	effects: ActiveEffect[];
	/** Items the character has marked as worn or wielded. */
	equipped: EquippedItem[];
}

/** Finished characters of a campaign, for the TV party board. */
export function listParty(campaignId: string): PartyMember[] {
	return getDb()
		.select({
			userId: users.id,
			name: users.displayName,
			portrait: characters.portrait,
			species: characters.species,
			className: characters.className,
			level: characters.level,
			resources: characters.resources
		})
		.from(users)
		.innerJoin(characters, eq(characters.userId, users.id))
		.where(
			and(
				eq(users.campaignId, campaignId),
				eq(users.role, 'player'),
				isNotNull(characters.completedAt)
			)
		)
		.orderBy(asc(users.displayName))
		.all()
		.map((row) => ({
			...row,
			portrait: row.portrait ? uploadUrl('portraits', row.portrait) : null,
			effects: listCharacterEffects(row.userId),
			equipped: listEquipped(row.userId)
		}));
}
