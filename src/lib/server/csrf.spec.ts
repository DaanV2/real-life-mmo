import { describe, expect, it } from 'vitest';
import { isCrossSiteRequest } from './csrf';

const form = 'application/x-www-form-urlencoded';

function req(method: string, headers: Record<string, string>) {
	return { method, headers: new Headers(headers) };
}

describe('isCrossSiteRequest', () => {
	it('allows same-host posts over plain http on any LAN IP', () => {
		const r = req('POST', {
			origin: 'http://192.168.1.20:3000',
			host: '192.168.1.20:3000',
			'content-type': form
		});
		expect(isCrossSiteRequest(r)).toBe(false);
	});

	it('blocks posts from another host', () => {
		const r = req('POST', {
			origin: 'http://evil.example',
			host: '192.168.1.20:3000',
			'content-type': form
		});
		expect(isCrossSiteRequest(r)).toBe(true);
	});

	it('blocks form posts without an Origin header', () => {
		const r = req('POST', { host: 'localhost:3000', 'content-type': form });
		expect(isCrossSiteRequest(r)).toBe(true);
	});

	it('ignores safe methods and JSON requests', () => {
		expect(isCrossSiteRequest(req('GET', { origin: 'http://evil.example', host: 'a' }))).toBe(
			false
		);
		const json = req('POST', {
			origin: 'http://evil.example',
			host: 'a',
			'content-type': 'application/json'
		});
		expect(isCrossSiteRequest(json)).toBe(false);
	});

	it('accepts the configured ORIGIN', () => {
		const r = req('POST', {
			origin: 'https://rlmmo.example',
			host: 'internal:3000',
			'content-type': form
		});
		expect(isCrossSiteRequest(r, 'https://rlmmo.example/')).toBe(false);
	});
});
