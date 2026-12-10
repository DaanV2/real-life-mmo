import { describe, expect, it } from 'vitest';
import {
	UPLOAD_CATEGORIES,
	canDeleteUpload,
	canUpload,
	isSharedCategory,
	isUploadCategory,
	maxUploadBytes,
	uploadCategoriesFor
} from './upload-rules';

describe('upload rules', () => {
	it('lets the GM use every shared category but not portraits', () => {
		expect(uploadCategoriesFor('gm')).toEqual(['backgrounds', 'item-icons', 'status-icons']);
		expect(canUpload('gm', 'backgrounds')).toBe(true);
		expect(canUpload('gm', 'portraits')).toBe(false);
		expect(UPLOAD_CATEGORIES).toContain('portraits');
		expect(isSharedCategory('portraits')).toBe(false);
		expect(isSharedCategory('backgrounds')).toBe(true);
	});

	it('limits players to portraits and the TV to nothing', () => {
		expect(uploadCategoriesFor('player')).toEqual(['portraits']);
		expect(canUpload('player', 'portraits')).toBe(true);
		expect(canUpload('player', 'backgrounds')).toBe(false);
		expect(canUpload('display', 'portraits')).toBe(false);
	});

	it('rejects unknown categories', () => {
		expect(canUpload('gm', '../etc')).toBe(false);
		expect(isUploadCategory('status-icons')).toBe(true);
		expect(isUploadCategory('nope')).toBe(false);
	});

	it('only lets the GM delete', () => {
		expect(canDeleteUpload('gm')).toBe(true);
		expect(canDeleteUpload('player')).toBe(false);
	});

	it('converts megabytes to bytes', () => {
		expect(maxUploadBytes(10)).toBe(10 * 1024 * 1024);
	});
});
