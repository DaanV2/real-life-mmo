#!/usr/bin/env node
// Assemble a self-contained Node bundle (zip) for the CURRENT platform/arch.
//
//   node scripts/package-bundle.mjs [--skip-build] [--version 1.2.3] [--platform linux-x64] [--out dist]
//
// Output: <out>/real-life-mmo-v<version>-<platform>.zip containing build/, drizzle/,
// package.json, package-lock.json, production node_modules (native modules compiled/
// downloaded for this machine), start.sh, start.bat, .env.example, README.md, LICENSE.
// Native deps (better-sqlite3, @node-rs/argon2) are platform specific, so run this on
// each target platform (the release workflow does so with a runner matrix).

import { execFileSync, execSync } from 'node:child_process';
import {
	chmodSync,
	cpSync,
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const { values: args } = parseArgs({
	options: {
		'skip-build': { type: 'boolean', default: false },
		version: { type: 'string' },
		platform: { type: 'string' },
		out: { type: 'string', default: 'dist' }
	}
});

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const version = (args.version || pkg.version).replace(/^v/, '');
const osName = { win32: 'windows', darwin: 'macos' }[process.platform] ?? process.platform;
const platform = args.platform || `${osName}-${process.arch}`;
const name = `${pkg.name}-v${version}-${platform}`;
const outDir = resolve(root, args.out);
const bundleDir = join(outDir, name);
const zipPath = join(outDir, `${name}.zip`);

const run = (cmd, cwd = root) => {
	console.log(`$ ${cmd}${cwd !== root ? `   (in ${cwd})` : ''}`);
	// String command + shell so `npm` (npm.cmd) works on Windows.
	execSync(cmd, { cwd, stdio: 'inherit' });
};

// 1. Build ---------------------------------------------------------------------
if (!args['skip-build']) run('npm run build');
for (const required of ['build', 'drizzle', 'package-lock.json']) {
	if (!existsSync(join(root, required))) {
		console.error(
			`Missing ${required}/ — ${required === 'build' ? 'run `npm run build` first' : 'it is required in the bundle'}.`
		);
		process.exit(1);
	}
}

// 2. Stage files ---------------------------------------------------------------
rmSync(bundleDir, { recursive: true, force: true });
rmSync(zipPath, { force: true });
mkdirSync(bundleDir, { recursive: true });

const copy = (src, { optional = false } = {}) => {
	const from = join(root, src);
	if (!existsSync(from)) {
		if (optional) return false;
		throw new Error(`Missing required file: ${src}`);
	}
	cpSync(from, join(bundleDir, src), { recursive: true });
	return true;
};

copy('build');
copy('drizzle');
copy('package-lock.json');
copy('start.sh');
copy('start.bat');
copy('README.md', { optional: true });
copy('LICENSE', { optional: true });
copy('.npmrc', { optional: true });
if (!copy('.env.example', { optional: true })) {
	writeFileSync(
		join(bundleDir, '.env.example'),
		[
			'# Copy to .env and adjust as needed.',
			'PORT=3000',
			'HOST=0.0.0.0',
			'DATA_DIR=./data',
			'# ORIGIN=http://192.168.1.10:3000',
			'MAX_UPLOAD_MB=10',
			''
		].join('\n')
	);
}

// package.json: keep everything (so the lockfile stays in sync for `npm ci`), but only
// the `start` script; `prepare` etc. would need devDependencies.
const bundlePkg = { ...pkg, version, scripts: { start: 'node build' } };
writeFileSync(join(bundleDir, 'package.json'), JSON.stringify(bundlePkg, null, '\t') + '\n');

if (process.platform !== 'win32') chmodSync(join(bundleDir, 'start.sh'), 0o755);

// 3. Production dependencies for this platform ----------------------------------
run('npm ci --omit=dev --ignore-scripts --no-audit --no-fund', bundleDir);
rmSync(join(bundleDir, 'node_modules', '.bin'), { recursive: true, force: true });

// 4. Verify native modules load on this platform (argon2 ships per-platform packages)
run(
	`node -e "const D=require('better-sqlite3');new D(':memory:').prepare('select 1').get();require('@node-rs/argon2').hashSync('x');console.log('native modules OK')"`,
	bundleDir
);

// 5. Zip -------------------------------------------------------------------------
console.log(`Creating ${zipPath}`);
if (process.platform === 'win32') {
	// Windows' bundled bsdtar can write zip (Git Bash's GNU tar cannot).
	const tar = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
	execFileSync(tar, ['-a', '-c', '-f', zipPath, name], { cwd: outDir, stdio: 'inherit' });
} else if (process.platform === 'darwin') {
	execFileSync('ditto', ['-c', '-k', '--keepParent', name, zipPath], {
		cwd: outDir,
		stdio: 'inherit'
	});
} else {
	execFileSync('zip', ['-r', '-y', '-q', zipPath, name], { cwd: outDir, stdio: 'inherit' });
}

console.log(`\nBundle ready: ${zipPath}`);
