import { deflateSync } from 'node:zlib';

// Synthetic images for the screenshot seed: real PNGs (the upload endpoints check magic bytes),
// generated here so no photo ever ends up in a review screenshot.

export function crc32(buf: Buffer): number {
	let c = ~0;
	for (const byte of buf) {
		c ^= byte;
		for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
	}
	return ~c >>> 0;
}

export function chunk(type: string, data: Buffer): Buffer {
	const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
	const out = Buffer.alloc(body.length + 8);
	out.writeUInt32BE(data.length, 0);
	body.copy(out, 4);
	out.writeUInt32BE(crc32(body), body.length + 4);
	return out;
}

type Rgb = [number, number, number];

/** A diagonal gradient from `from` to `to`, with a soft bright blob so crops look like art. */
export function gradientPng(width: number, height: number, from: Rgb, to: Rgb): Buffer {
	const raw = Buffer.alloc((width * 3 + 1) * height);
	for (let y = 0; y < height; y++) {
		raw[y * (width * 3 + 1)] = 0;
		for (let x = 0; x < width; x++) {
			const t = (x / width + y / height) / 2;
			const dx = x / width - 0.5;
			const dy = y / height - 0.4;
			const glow = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 2.4) * 90;
			for (let c = 0; c < 3; c++) {
				const value = from[c] + (to[c] - from[c]) * t + glow;
				raw[y * (width * 3 + 1) + 1 + x * 3 + c] = Math.max(0, Math.min(255, Math.round(value)));
			}
		}
	}
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8; // bit depth
	header[9] = 2; // RGB
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(raw)),
		chunk('IEND', Buffer.alloc(0))
	]);
}
