import { describe, expect, it } from 'vitest';
import { joinBase, joinUrl, matrixToSvg } from './qr';

describe('matrixToSvg', () => {
	it('merges horizontal runs and offsets by the quiet zone', () => {
		const svg = matrixToSvg(
			[
				[true, true, false],
				[false, true, true],
				[false, false, false]
			],
			1
		);
		expect(svg.size).toBe(5);
		expect(svg.path).toBe('M1 1h2v1h-2zM2 2h2v1h-2z');
	});

	it('draws nothing for an empty code', () => {
		expect(matrixToSvg([[false]], 0)).toEqual({ size: 1, path: '' });
	});
});

describe('joinBase', () => {
	const lan = ['http://192.168.1.20:3000'];
	it('swaps a loopback origin for the LAN URL', () => {
		expect(joinBase('http://localhost:3000', lan)).toBe(lan[0]);
		expect(joinBase('http://127.0.0.1:3000', lan)).toBe(lan[0]);
	});
	it('keeps a LAN origin and falls back when there is no LAN address', () => {
		expect(joinBase('http://192.168.1.50:3000', lan)).toBe('http://192.168.1.50:3000');
		expect(joinBase('http://localhost:3000', [])).toBe('http://localhost:3000');
	});
});

describe('joinUrl', () => {
	it('builds the join link', () => {
		expect(joinUrl('http://10.0.0.2:3000/', 'ABCD-EFGH')).toBe(
			'http://10.0.0.2:3000/join?code=ABCD-EFGH'
		);
	});
});
