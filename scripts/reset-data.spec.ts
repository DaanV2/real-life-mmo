import { describe, expect, it } from 'vitest';
import { checkResetTarget as check } from './reset-data.mjs';

// Pure path checks only: nothing is deleted in these tests.
describe.each([
	{ os: 'posix', root: '/home/me/rlmmo', sep: '/' },
	{ os: 'windows', root: 'C:\\Users\\me\\rlmmo', sep: '\\' }
])('checkResetTarget ($os)', ({ root, sep }) => {
	it('allows try-out folders inside the project', () => {
		expect(check(root, 'data-try', sep).ok).toBe(true);
		expect(check(root, './scratch/data-2', sep).ok).toBe(true);
	});

	it('refuses the real data folder however it is spelled', () => {
		for (const target of ['data', './data', 'data/', './data/', 'x/../data']) {
			expect(check(root, target, sep).ok, target).toBe(false);
		}
	});

	it('refuses the project folder and anything outside it', () => {
		for (const target of ['.', './', '..', '../other', sep === '/' ? '/tmp' : 'D:\\games']) {
			expect(check(root, target, sep).ok, target).toBe(false);
		}
	});
});

it('treats Windows paths case-insensitively', () => {
	expect(check('C:\\Users\\me\\rlmmo', 'DATA', '\\').ok).toBe(false);
});
