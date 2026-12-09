// Deletes a try-out data folder (used by `just reset`). Refuses the real data folder, the
// project root and anything outside the project, however the path is spelled ("./data/", ".").
import { rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Resolves `target` against `root` and decides whether it may be deleted.
 * @param {string} root project folder
 * @param {string} target folder given by the user
 * @param {string} [sep] path separator of the platform, '/' or '\\' (tests pass both)
 * @returns {{ ok: true, path: string } | { ok: false, reason: string }}
 */
export function checkResetTarget(root, target, sep = path.sep) {
	const resolve = sep === '/' ? path.posix.resolve : path.win32.resolve;
	const resolvedRoot = resolve(root);
	const resolved = resolve(resolvedRoot, target);
	/** @type {(a: string, b: string) => boolean} */
	const same = (a, b) => (sep === '/' ? a === b : a.toLowerCase() === b.toLowerCase());
	const inside = (sep === '/' ? resolved : resolved.toLowerCase()).startsWith(
		(sep === '/' ? resolvedRoot : resolvedRoot.toLowerCase()) + sep
	);

	if (same(resolved, resolvedRoot) || same(resolved, resolve(resolvedRoot, 'data'))) {
		return { ok: false, reason: 'that is the project or your real data folder' };
	}
	if (!inside) return { ok: false, reason: 'it is outside the project' };
	return { ok: true, path: resolved };
}

// Run only when executed directly, not when imported by the tests.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const target = process.argv[2];
	if (!target) {
		console.error('Usage: node scripts/reset-data.mjs <folder>');
		process.exit(1);
	}
	const result = checkResetTarget(process.cwd(), target);
	if (!result.ok) {
		console.error(`Refusing to delete "${target}": ${result.reason}.`);
		process.exit(1);
	}
	rmSync(result.path, { recursive: true, force: true });
	console.log(`Deleted ${path.relative(process.cwd(), result.path)}`);
}
