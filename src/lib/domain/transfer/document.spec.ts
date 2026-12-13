import { describe, expect, it } from 'vitest';
import { parseDocument } from './document';

const HASH = `$argon2id$v=19$m=19456,t=2,p=1$${'a'.repeat(22)}$${'b'.repeat(43)}`;

/** The smallest file someone would write by hand. */
const minimal = {
	format: 'real-life-mmo',
	version: 1,
	campaign: { name: 'Preset' },
	template: { builtin: 'dnd5e' }
};

const parse = (value: unknown) => parseDocument(JSON.stringify(value));
const where = (value: unknown) => {
	const result = parse(value);
	return result.ok ? 'ok' : result.error.where;
};

describe('parseDocument', () => {
	it('fills in everything a hand-written preset leaves out', () => {
		const result = parse(minimal);
		expect(result.ok && result.value).toMatchObject({
			campaign: { name: 'Preset', signupMode: 'invite', hiddenTvPanels: [] },
			currencies: [],
			items: [],
			effects: [],
			scenes: []
		});
		expect(result.ok && result.value.characters).toBeUndefined();
	});

	it('refuses files that are not exports, or from another version', () => {
		expect(parseDocument('name,description')).toMatchObject({ error: { code: 'not_export' } });
		expect(parse({ hello: 'world' })).toMatchObject({ error: { code: 'not_export' } });
		expect(parse({ ...minimal, version: 2 })).toMatchObject({ error: { code: 'version' } });
	});

	it('says where a value is wrong', () => {
		expect(where({ ...minimal, campaign: { name: ' ' } })).toBe('campaign.name');
		expect(where({ ...minimal, template: { builtin: 'chess' } })).toBe('template.builtin');
		expect(where({ ...minimal, template: { custom: { name: 'x' } } })).toBe('template.custom');
		expect(where({ ...minimal, items: [{ name: 'Rope' }, { name: '' }] })).toBe('items[1]');
		expect(where({ ...minimal, items: [{ name: 'Rope' }, { name: 'Rope' }] })).toBe(
			'items[1].name'
		);
		expect(where({ ...minimal, items: [{ name: 'Rope', icon: '../app.db' }] })).toBe(
			'items[0].icon'
		);
		expect(where({ ...minimal, images: { backgrounds: { '../x.png': '' } } })).toBe(
			'images.backgrounds.../x.png'
		);
	});

	it('checks characters and what they refer to', () => {
		const hero = { name: 'Aria', passwordHash: HASH };
		expect(where({ ...minimal, characters: [hero] })).toBe('ok');
		expect(where({ ...minimal, characters: [{ name: 'Aria' }] })).toBe(
			'characters[0].passwordHash'
		);
		const costly = HASH.replace('m=19456', 'm=999999');
		expect(where({ ...minimal, characters: [{ ...hero, passwordHash: costly }] })).toBe(
			'characters[0].passwordHash'
		);
		expect(where({ ...minimal, characters: [hero, { ...hero, name: 'ARIA' }] })).toBe(
			'characters[1].name'
		);
		expect(
			where({ ...minimal, characters: [{ ...hero, inventory: [{ item: 'Rope', quantity: 1 }] }] })
		).toBe('characters[0].inventory[0].item');
		expect(where({ ...minimal, characters: [{ ...hero, coins: { Gold: 3 } }] })).toBe(
			'characters[0].coins.Gold'
		);
	});
});
