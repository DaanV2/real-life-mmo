import { describe, expect, it } from 'vitest';
import { detectImageType } from './image-type';

const bytes = (...values: number[]) =>
	new Uint8Array([...values, ...new Array<number>(16).fill(0)]);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe('detectImageType', () => {
	it('recognizes PNG, JPEG, WebP and GIF', () => {
		expect(detectImageType(bytes(0x89, ...ascii('PNG\r\n'), 0x1a, 0x0a))?.ext).toBe('png');
		expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe('jpg');
		expect(detectImageType(bytes(...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WEBP')))?.ext).toBe(
			'webp'
		);
		expect(detectImageType(bytes(...ascii('GIF89a')))?.ext).toBe('gif');
	});

	it('rejects anything else, including disguised files', () => {
		expect(detectImageType(bytes(...ascii('<svg')))).toBeNull();
		expect(detectImageType(bytes(...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WAVE')))).toBeNull();
		expect(detectImageType(new Uint8Array())).toBeNull();
	});
});
