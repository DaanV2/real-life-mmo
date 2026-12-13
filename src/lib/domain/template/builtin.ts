import type { RuleTemplate } from './types';

const k = (key: string) => ({ key });

export const DND5E: RuleTemplate = {
	id: 'dnd5e',
	name: k('template_dnd5e'),
	builtin: true,
	modifier: 'dnd',
	proficiency: 'dnd',
	initiative: 'ordered',
	speciesLabel: k('label_species'),
	classLabel: k('label_class'),
	attributes: [
		{ key: 'str', label: k('attr_strength'), short: 'STR', min: 1, max: 30, default: 10 },
		{ key: 'dex', label: k('attr_dexterity'), short: 'DEX', min: 1, max: 30, default: 10 },
		{ key: 'con', label: k('attr_constitution'), short: 'CON', min: 1, max: 30, default: 10 },
		{ key: 'int', label: k('attr_intelligence'), short: 'INT', min: 1, max: 30, default: 10 },
		{ key: 'wis', label: k('attr_wisdom'), short: 'WIS', min: 1, max: 30, default: 10 },
		{ key: 'cha', label: k('attr_charisma'), short: 'CHA', min: 1, max: 30, default: 10 }
	],
	resources: [
		{ key: 'hp', label: k('res_hp'), display: 'bar', color: 'hp', defaultMax: 10 },
		{ key: 'hit_dice', label: k('res_hit_dice'), display: 'pips', color: 'stamina', defaultMax: 1 }
	],
	stats: [
		{ key: 'ac', label: k('stat_ac'), default: 10 },
		{ key: 'speed', label: k('stat_speed'), default: 30 },
		{ key: 'temp_hp', label: k('stat_temp_hp'), default: 0 }
	],
	suggestions: {
		species: [
			'Dragonborn',
			'Dwarf',
			'Elf',
			'Gnome',
			'Half-Elf',
			'Half-Orc',
			'Halfling',
			'Human',
			'Tiefling'
		],
		classes: [
			'Barbarian',
			'Bard',
			'Cleric',
			'Druid',
			'Fighter',
			'Monk',
			'Paladin',
			'Ranger',
			'Rogue',
			'Sorcerer',
			'Warlock',
			'Wizard'
		]
	}
};

export const DAGGERHEART: RuleTemplate = {
	id: 'daggerheart',
	name: k('template_daggerheart'),
	builtin: true,
	modifier: 'flat',
	proficiency: 'none',
	initiative: 'spotlight',
	speciesLabel: k('label_ancestry'),
	classLabel: k('label_class'),
	attributes: [
		{ key: 'agility', label: k('attr_agility'), min: -5, max: 10, default: 0 },
		{ key: 'strength', label: k('attr_strength'), min: -5, max: 10, default: 0 },
		{ key: 'finesse', label: k('attr_finesse'), min: -5, max: 10, default: 0 },
		{ key: 'instinct', label: k('attr_instinct'), min: -5, max: 10, default: 0 },
		{ key: 'presence', label: k('attr_presence'), min: -5, max: 10, default: 0 },
		{ key: 'knowledge', label: k('attr_knowledge'), min: -5, max: 10, default: 0 }
	],
	resources: [
		{ key: 'hp', label: k('res_hp'), display: 'pips', color: 'hp', defaultMax: 6 },
		{
			key: 'stress',
			label: k('res_stress'),
			display: 'pips',
			color: 'stress',
			defaultMax: 6,
			startsEmpty: true
		},
		{ key: 'hope', label: k('res_hope'), display: 'pips', color: 'hope', defaultMax: 6 },
		{ key: 'armor', label: k('res_armor'), display: 'pips', color: 'armor', defaultMax: 3 }
	],
	stats: [
		{ key: 'evasion', label: k('stat_evasion'), default: 10 },
		{ key: 'threshold_major', label: k('stat_threshold_major'), default: 5 },
		{ key: 'threshold_severe', label: k('stat_threshold_severe'), default: 10 },
		{ key: 'proficiency', label: k('stat_proficiency'), default: 1 }
	],
	suggestions: {
		species: [
			'Clank',
			'Drakona',
			'Dwarf',
			'Elf',
			'Faerie',
			'Faun',
			'Firbolg',
			'Fungril',
			'Galapa',
			'Giant',
			'Goblin',
			'Halfling',
			'Human',
			'Infernis',
			'Katari',
			'Orc',
			'Ribbet',
			'Simiah'
		],
		classes: [
			'Bard',
			'Druid',
			'Guardian',
			'Ranger',
			'Rogue',
			'Seraph',
			'Sorcerer',
			'Warrior',
			'Wizard'
		]
	}
};

export const BUILTIN_TEMPLATES: readonly RuleTemplate[] = [DND5E, DAGGERHEART];
