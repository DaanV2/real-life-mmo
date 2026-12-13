import { asc, eq } from 'drizzle-orm';
import type { DbExecutor } from '../db';
import { combatants, encounters, users } from '../db/schema';
import { emit } from '../events';

export function findEncounter(db: DbExecutor, campaignId: string) {
	return db.select().from(encounters).where(eq(encounters.campaignId, campaignId)).get();
}

export function runningEncounter(db: DbExecutor, campaignId: string) {
	const encounter = findEncounter(db, campaignId);
	return encounter?.active ? encounter : undefined;
}

export function orderedRows(db: DbExecutor, encounterId: string) {
	return db
		.select({
			id: combatants.id,
			userId: combatants.userId,
			name: combatants.name,
			initiative: combatants.initiative,
			queuedAt: combatants.queuedAt
		})
		.from(combatants)
		.where(eq(combatants.encounterId, encounterId))
		.orderBy(asc(combatants.position), asc(combatants.id))
		.all();
}

export function writeOrder(db: DbExecutor, ids: string[]): void {
	ids.forEach((id, position) => {
		db.update(combatants).set({ position }).where(eq(combatants.id, id)).run();
	});
}

export function announce(campaignId: string): void {
	emit({ type: 'initiative.updated', campaignId, userId: '' });
}

export function displayName(db: DbExecutor, row: { userId: string | null; name: string }): string {
	if (!row.userId) return row.name;
	return (
		db.select({ name: users.displayName }).from(users).where(eq(users.id, row.userId)).get()
			?.name ?? row.name
	);
}
