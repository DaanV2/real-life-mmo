import { describe, expect, it } from 'vitest';
import { FORBIDDEN, guard, homeFor } from './guards';

describe('route guards', () => {
	it('forces /setup until a user exists', () => {
		expect(guard({ pathname: '/', hasUsers: false, role: null })).toBe('/setup');
		expect(guard({ pathname: '/login', hasUsers: false, role: null })).toBe('/setup');
		expect(guard({ pathname: '/setup', hasUsers: false, role: null })).toBeNull();
	});

	it('lets the TV load uploaded images and the event stream, but not the upload page', () => {
		expect(
			guard({ pathname: '/uploads/backgrounds/a.png', hasUsers: true, role: 'display' })
		).toBeNull();
		expect(guard({ pathname: '/api/events', hasUsers: true, role: 'display' })).toBeNull();
		expect(guard({ pathname: '/uploads', hasUsers: true, role: 'display' })).toBe('/display');
	});

	it('closes /setup once users exist', () => {
		expect(guard({ pathname: '/setup', hasUsers: true, role: null })).toBe('/login');
		expect(guard({ pathname: '/setup', hasUsers: true, role: 'gm' })).toBe('/admin');
	});

	it('requires a session for app routes', () => {
		expect(guard({ pathname: '/character', hasUsers: true, role: null })).toBe('/login');
		expect(guard({ pathname: '/login', hasUsers: true, role: null })).toBeNull();
		expect(guard({ pathname: '/signup', hasUsers: true, role: null })).toBeNull();
		expect(guard({ pathname: '/join', hasUsers: true, role: null })).toBeNull();
	});

	it('enforces roles', () => {
		expect(guard({ pathname: '/admin', hasUsers: true, role: 'player' })).toBe(FORBIDDEN);
		expect(guard({ pathname: '/admin/users', hasUsers: true, role: 'gm' })).toBeNull();
		expect(guard({ pathname: '/administrator', hasUsers: true, role: 'player' })).toBeNull();
		expect(guard({ pathname: '/character', hasUsers: true, role: 'display' })).toBe('/display');
		expect(guard({ pathname: '/display', hasUsers: true, role: 'player' })).toBe(FORBIDDEN);
		expect(guard({ pathname: '/create', hasUsers: true, role: 'player' })).toBeNull();
		expect(guard({ pathname: '/create', hasUsers: true, role: 'gm' })).toBe(FORBIDDEN);
		expect(guard({ pathname: '/minigames/m1', hasUsers: true, role: 'player' })).toBeNull();
		expect(guard({ pathname: '/minigames/m1', hasUsers: true, role: 'gm' })).toBe(FORBIDDEN);
		expect(guard({ pathname: '/admin/minigames', hasUsers: true, role: 'player' })).toBe(FORBIDDEN);
	});

	it('sends signed-in users home from / and auth pages', () => {
		expect(guard({ pathname: '/', hasUsers: true, role: 'player' })).toBe('/character');
		expect(guard({ pathname: '/login', hasUsers: true, role: 'gm' })).toBe('/admin');
		expect(guard({ pathname: '/join', hasUsers: true, role: 'player' })).toBe('/character');
		expect(homeFor('display')).toBe('/display');
	});
});
