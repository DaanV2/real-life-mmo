// Which upload categories exist and who may use them. Pure logic so it can be unit tested.

export const UPLOAD_CATEGORIES = [
	'portraits',
	'backgrounds',
	'item-icons',
	'status-icons'
] as const;
export type UploadCategory = (typeof UPLOAD_CATEGORIES)[number];

type UploadRole = 'gm' | 'player' | 'display';

/** Names we generate ourselves: random hex + known extension. Anything else is rejected. */
const FILE_NAME = /^[a-z0-9-]+\.(png|jpg|webp|gif)$/;

export function isSafeFileName(name: string): boolean {
	return FILE_NAME.test(name);
}

/** Categories shown on the upload page, in display order, per role. */
export function uploadCategoriesFor(role: UploadRole): UploadCategory[] {
	// Portraits belong to a character sheet, so only players upload them (see /api/portrait).
	if (role === 'gm') return UPLOAD_CATEGORIES.filter((category) => category !== 'portraits');
	return role === 'player' ? ['portraits'] : [];
}

/** Categories handled by the generic `/api/upload` endpoint (portraits use `/api/portrait`). */
export function isSharedCategory(category: UploadCategory): boolean {
	return category !== 'portraits';
}

export function canUpload(role: UploadRole, category: string): category is UploadCategory {
	return (uploadCategoriesFor(role) as string[]).includes(category);
}

/** Deleting files is a GM job: everyone shares the campaign's backgrounds and icons. */
export function canDeleteUpload(role: UploadRole): boolean {
	return role === 'gm';
}

export function isUploadCategory(value: string): value is UploadCategory {
	return (UPLOAD_CATEGORIES as readonly string[]).includes(value);
}

/** Largest accepted file, in bytes. */
export function maxUploadBytes(maxUploadMb: number): number {
	return maxUploadMb * 1024 * 1024;
}
