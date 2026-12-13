import { randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from '$app/env/private';
import { detectImageType, type ImageType } from '#lib/domain/upload/image-type.ts';
import type { UploadCategory } from '#lib/domain/upload/upload-rules.ts';

// Uploaded files live in `${DATA_DIR}/uploads/<category>/` and are served by
// src/routes/uploads/[category]/[file]/+server.ts. Categories and who may use them live in
// #lib/upload-rules.ts.

export {
	UPLOAD_CATEGORIES,
	isUploadCategory,
	type UploadCategory
} from '#lib/domain/upload/upload-rules.ts';

/** Names we generate ourselves: random hex + known extension. Anything else is rejected. */
const FILE_NAME = /^[a-z0-9-]+\.(png|jpg|webp|gif)$/;

export function isSafeFileName(name: string): boolean {
	return FILE_NAME.test(name);
}

function uploadPath(category: UploadCategory, name: string): string {
	if (!isSafeFileName(name)) throw new Error(`Unsafe upload file name: ${name}`);
	return path.resolve(process.cwd(), DATA_DIR, 'uploads', category, name);
}

/** Public URL of an uploaded file. */
export function uploadUrl(category: UploadCategory, name: string): string {
	return `/uploads/${category}/${name}`;
}

/** Saves an image after checking its real type; returns null when it is not a supported image. */
export async function saveImage(
	category: UploadCategory,
	bytes: Uint8Array,
	prefix: string
): Promise<{ name: string; type: ImageType } | null> {
	const type = detectImageType(bytes);
	if (!type) return null;
	const name = `${prefix}-${randomBytes(6).toString('hex')}.${type.ext}`;
	const file = uploadPath(category, name);
	await mkdir(path.dirname(file), { recursive: true });
	await writeFile(file, bytes);
	return { name, type };
}

export async function readUpload(category: UploadCategory, name: string): Promise<Buffer | null> {
	try {
		return await readFile(uploadPath(category, name));
	} catch {
		return null;
	}
}

export interface UploadedFile {
	name: string;
	url: string;
}

/** Files in a category, newest first. */
export async function listUploads(category: UploadCategory): Promise<UploadedFile[]> {
	const dir = path.resolve(process.cwd(), DATA_DIR, 'uploads', category);
	let names: string[];
	try {
		names = await readdir(dir);
	} catch {
		return [];
	}
	const files = await Promise.all(
		names
			.filter(isSafeFileName)
			.map(async (name) => ({ name, mtime: (await stat(path.join(dir, name))).mtimeMs }))
	);
	return files
		.sort((a, b) => b.mtime - a.mtime)
		.map(({ name }) => ({ name, url: uploadUrl(category, name) }));
}

export async function deleteUpload(category: UploadCategory, name: string): Promise<void> {
	if (isSafeFileName(name)) await rm(uploadPath(category, name), { force: true });
}
