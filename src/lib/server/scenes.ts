import { and, asc, eq } from 'drizzle-orm';
import type { SceneInput } from '#lib/domain/scene/scene.ts';
import { getDb } from './db';
import { campaigns, scenes, type Scene } from './db/schema';
import { emit } from './events';
import { isSafeFileName } from './uploads';

function announce(campaignId: string): void {
	emit({ type: 'scene.changed', campaignId, userId: '' });
}

export function listScenes(campaignId: string): Scene[] {
	return getDb()
		.select()
		.from(scenes)
		.where(eq(scenes.campaignId, campaignId))
		.orderBy(asc(scenes.createdAt), asc(scenes.title))
		.all();
}

export function getScene(campaignId: string, id: string): Scene | undefined {
	return getDb()
		.select()
		.from(scenes)
		.where(and(eq(scenes.id, id), eq(scenes.campaignId, campaignId)))
		.get();
}

/** The scene the GM has put on screen, or undefined when none is set (or it was deleted). */
export function getActiveScene(campaign: { id: string; activeSceneId: string | null }) {
	return campaign.activeSceneId ? getScene(campaign.id, campaign.activeSceneId) : undefined;
}

/** Background names come from the upload list; ignore anything that isn't one of our files. */
function cleanBackground(background: string | null): string | null {
	return background && isSafeFileName(background) ? background : null;
}

export function createScene(
	campaignId: string,
	input: SceneInput,
	background: string | null
): Scene {
	const scene = getDb()
		.insert(scenes)
		.values({ campaignId, ...input, background: cleanBackground(background) })
		.returning()
		.get();
	announce(campaignId);
	return scene;
}

export function updateScene(
	campaignId: string,
	id: string,
	input: SceneInput,
	background: string | null
): boolean {
	const result = getDb()
		.update(scenes)
		.set({ ...input, background: cleanBackground(background) })
		.where(and(eq(scenes.id, id), eq(scenes.campaignId, campaignId)))
		.run();
	if (result.changes > 0) announce(campaignId);
	return result.changes > 0;
}

export function deleteScene(campaignId: string, id: string): boolean {
	const changed = getDb().transaction((tx) => {
		const result = tx
			.delete(scenes)
			.where(and(eq(scenes.id, id), eq(scenes.campaignId, campaignId)))
			.run();
		if (result.changes === 0) return false;
		tx.update(campaigns)
			.set({ activeSceneId: null })
			.where(and(eq(campaigns.id, campaignId), eq(campaigns.activeSceneId, id)))
			.run();
		return true;
	});
	if (changed) announce(campaignId);
	return changed;
}

/** Puts a scene on screen (or clears it with null). False when the scene isn't in the campaign. */
export function setActiveScene(campaignId: string, id: string | null): boolean {
	if (id !== null && !getScene(campaignId, id)) return false;
	getDb().update(campaigns).set({ activeSceneId: id }).where(eq(campaigns.id, campaignId)).run();
	announce(campaignId);
	return true;
}

/** Drops a deleted background file from the scenes that used it (uploads are shared). */
export function clearBackground(campaignId: string, fileName: string): void {
	const result = getDb()
		.update(scenes)
		.set({ background: null })
		.where(eq(scenes.background, fileName))
		.run();
	if (result.changes > 0) announce(campaignId);
}
