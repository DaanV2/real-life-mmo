import { chunk } from './png';

// Stitches same-sized PNG screenshots into one looping animated PNG (APNG), which GitHub and every
// current browser play inline. No decoding is needed: each frame's compressed IDAT data is copied
// as-is, so every frame must share the first frame's IHDR (size, bit depth, colour type).

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

type Chunk = { type: string; data: Buffer };

function readChunks(png: Buffer): Chunk[] {
	if (!png.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
	const chunks: Chunk[] = [];
	for (let at = 8; at < png.length;) {
		const length = png.readUInt32BE(at);
		const type = png.toString('ascii', at + 4, at + 8);
		chunks.push({ type, data: png.subarray(at + 8, at + 8 + length) });
		at += length + 12;
	}
	return chunks;
}

function uint32(value: number): Buffer {
	const out = Buffer.alloc(4);
	out.writeUInt32BE(value);
	return out;
}

/** Builds a looping APNG that shows each frame for `delayMs`. */
export function animatedPng(frames: Buffer[], delayMs: number): Buffer {
	const parsed = frames.map(readChunks);
	const ihdr = parsed[0].find((c) => c.type === 'IHDR')!.data;
	const width = ihdr.readUInt32BE(0);
	const height = ihdr.readUInt32BE(4);
	const out: Buffer[] = [SIGNATURE, chunk('IHDR', ihdr)];
	// acTL: frame count, loop forever.
	out.push(chunk('acTL', Buffer.concat([uint32(frames.length), uint32(0)])));
	let sequence = 0;
	for (const [i, chunks] of parsed.entries()) {
		const header = chunks.find((c) => c.type === 'IHDR')!.data;
		if (!header.equals(ihdr)) throw new Error(`frame ${i} differs in size or pixel format`);
		const fctl = Buffer.alloc(26);
		fctl.writeUInt32BE(sequence++, 0);
		fctl.writeUInt32BE(width, 4);
		fctl.writeUInt32BE(height, 8);
		// x/y offset 0, delay as delayMs/1000, dispose none, blend source.
		fctl.writeUInt16BE(delayMs, 20);
		fctl.writeUInt16BE(1000, 22);
		out.push(chunk('fcTL', fctl));
		for (const { data } of chunks.filter((c) => c.type === 'IDAT')) {
			// The first frame is also the still image older viewers show, so it keeps plain IDAT.
			out.push(
				i === 0 ? chunk('IDAT', data) : chunk('fdAT', Buffer.concat([uint32(sequence++), data]))
			);
		}
	}
	out.push(chunk('IEND', Buffer.alloc(0)));
	return Buffer.concat(out);
}
