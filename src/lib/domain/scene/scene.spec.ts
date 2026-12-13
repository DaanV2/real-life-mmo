import { describe, expect, it } from 'vitest';
import { SCENE_DESCRIPTION_MAX, SCENE_TITLE_MAX, cleanScene } from './scene';

describe('cleanScene', () => {
	it('trims and collapses the title', () => {
		expect(cleanScene({ title: '  The   Rusty  Tankard ', description: '  Smoky.  ' })).toEqual({
			ok: true,
			value: { title: 'The Rusty Tankard', description: 'Smoky.' }
		});
	});

	it('requires a title of reasonable length', () => {
		expect(cleanScene({ title: '   ', description: '' })).toEqual({
			ok: false,
			error: 'scene_title'
		});
		expect(cleanScene({ title: 'x'.repeat(SCENE_TITLE_MAX + 1), description: '' })).toEqual({
			ok: false,
			error: 'scene_title'
		});
	});

	it('limits the description', () => {
		expect(cleanScene({ title: 'a', description: 'x'.repeat(SCENE_DESCRIPTION_MAX + 1) })).toEqual({
			ok: false,
			error: 'scene_description'
		});
	});
});
