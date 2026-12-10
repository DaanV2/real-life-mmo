import { join } from 'node:path';

export const PASSWORD = 'secret-123';
export const TV = { username: 'tvscreen', password: 'screen-pass-1' };

// The first one is the "player" the device projects log in as; the long name is deliberate.
export const PLAYERS = [
	{ name: 'Aria Dawnseeker', species: 'Faun', className: 'Ranger' },
	{ name: 'Borin Stonefist', species: 'Dwarf', className: 'Warrior' },
	{ name: 'Cassandra Moonwhisper-Valenwood', species: 'Elf', className: 'Wizard' },
	{ name: 'Dax', species: 'Human', className: 'Rogue' },
	{ name: 'Elowen', species: 'Faerie', className: 'Bard' }
];

/** Saved login state of a role, in the (git-ignored) screenshots data dir. */
export function statePath(role: string, dirOnly = false): string {
	const dir = join('.screenshots-data', 'states');
	return dirOnly ? dir : join(dir, `${role}.json`);
}
