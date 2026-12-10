// Line icons on a 24×24 grid (stroke, no fill), drawn for this app.

const ICONS = {
	character: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
	combat: ['M5 19 19 5', 'M15 5h4v4', 'M5 5l6 6', 'M14 14l5 5', 'M3.5 17.5l3 3'],
	inventory: [
		'M4 8.5h16v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V8.5Z',
		'M8.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5',
		'M10 13h4'
	],
	trade: ['M4 8h14l-3.5-3.5', 'M20 16H6l3.5 3.5'],
	chat: ['M4 5.5h16v10H10l-4.5 4v-4H4v-10Z', 'M8.5 10.5h.01', 'M12 10.5h.01', 'M15.5 10.5h.01'],
	initiative: [
		'M6 4.5h12',
		'M6 19.5h12',
		'M7.5 4.5c0 4 4.5 5 4.5 7.5s-4.5 3.5-4.5 7.5',
		'M16.5 4.5c0 4-4.5 5-4.5 7.5s4.5 3.5 4.5 7.5'
	],
	scene: ['M3.5 5.5h17v13h-17z', 'M3.5 15.5l5-5 4 4 2.5-2.5 5.5 5.5', 'M15.5 9h.01'],
	admin: ['M12 3.5 19 6v5.5c0 4.2-3 7.5-7 9-4-1.5-7-4.8-7-9V6l7-2.5Z', 'M9 12l2 2 4-4'],
	display: ['M3.5 5h17v11h-17z', 'M8.5 20h7', 'M12 16v4'],
	upload: ['M12 16V4.5', 'M7.5 9 12 4.5 16.5 9', 'M4.5 14.5V19.5h15v-5'],
	more: ['M5.5 12h.01', 'M12 12h.01', 'M18.5 12h.01'],
	logout: ['M14 4.5h4.5v15H14', 'M10 8l-4 4 4 4', 'M6 12h9.5'],
	sun: [
		'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
		'M12 2.5v2',
		'M12 19.5v2',
		'M4.6 4.6l1.4 1.4',
		'M18 18l1.4 1.4',
		'M2.5 12h2',
		'M19.5 12h2',
		'M4.6 19.4 6 18',
		'M18 6l1.4-1.4'
	],
	moon: ['M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z'],
	auto: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z', 'M12 3.5v17a8.5 8.5 0 0 0 0-17Z'],
	minus: ['M6 12h12'],
	plus: ['M12 6v12', 'M6 12h12']
} as const;

export type IconName = keyof typeof ICONS;

export function iconPaths(name: IconName): readonly string[] {
	return ICONS[name];
}
