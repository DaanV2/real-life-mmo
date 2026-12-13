import { asc, eq } from 'drizzle-orm';
import type { TemplateBody } from '#lib/domain/template/custom.ts';
import type { RuleTemplate } from '#lib/domain/template/types.ts';
import { getDb } from './db';
import { campaigns, templates } from './db/schema';

function toTemplate(row: { id: string; body: TemplateBody }): RuleTemplate {
	return { ...row.body, id: row.id, builtin: false };
}

export function listCustomTemplates(): RuleTemplate[] {
	return getDb()
		.select()
		.from(templates)
		.orderBy(asc(templates.createdAt), asc(templates.id))
		.all()
		.map(toTemplate);
}

export function getCustomTemplate(id: string): RuleTemplate | undefined {
	const row = getDb().select().from(templates).where(eq(templates.id, id)).get();
	return row ? toTemplate(row) : undefined;
}

export function createCustomTemplate(body: TemplateBody): string {
	return getDb().insert(templates).values({ body }).returning({ id: templates.id }).get().id;
}

/** Returns false when the template does not exist. */
export function updateCustomTemplate(id: string, body: TemplateBody): boolean {
	const result = getDb()
		.update(templates)
		.set({ body, updatedAt: new Date() })
		.where(eq(templates.id, id))
		.run();
	return result.changes > 0;
}

export type DeleteTemplateResult = 'deleted' | 'missing' | 'in_use';

/** A template still used by a campaign cannot be deleted (its characters would lose their sheet). */
export function deleteCustomTemplate(id: string): DeleteTemplateResult {
	return getDb().transaction((tx) => {
		const used = tx
			.select({ id: campaigns.id })
			.from(campaigns)
			.where(eq(campaigns.templateId, id))
			.get();
		if (used) return 'in_use';
		return tx.delete(templates).where(eq(templates.id, id)).run().changes > 0
			? 'deleted'
			: 'missing';
	});
}
