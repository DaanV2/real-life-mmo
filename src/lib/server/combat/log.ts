import { and, desc, eq, lte } from 'drizzle-orm';
import { LOG_KEEP, type LogData, type LogKind } from '#lib/domain/combat/initiative.ts';
import type { DbExecutor } from '../db';
import { combatLog } from '../db/schema';

export function log(db: DbExecutor, campaignId: string, kind: LogKind, data: LogData = {}): void {
	db.insert(combatLog).values({ campaignId, kind, data }).run();
	const old = db
		.select({ id: combatLog.id })
		.from(combatLog)
		.where(eq(combatLog.campaignId, campaignId))
		.orderBy(desc(combatLog.id))
		.limit(1)
		.offset(LOG_KEEP)
		.get();
	if (old) {
		db.delete(combatLog)
			.where(and(eq(combatLog.campaignId, campaignId), lte(combatLog.id, old.id)))
			.run();
	}
}
