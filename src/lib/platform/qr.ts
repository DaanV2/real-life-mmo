// Pure helpers for the join QR on the TV board. The matrix itself comes from server/qr.ts.
// Unit tested in qr.spec.ts.

/** Quiet zone around the code, in modules (the QR spec asks for 4). */
export const QR_QUIET_ZONE = 4;

export interface QrSvg {
	/** Side of the square viewBox, quiet zone included. */
	size: number;
	/** SVG path data: one rectangle per horizontal run of dark modules. */
	path: string;
}

/** Turns a module matrix (true = dark) into path data inside a quiet zone. */
export function matrixToSvg(matrix: boolean[][], quiet = QR_QUIET_ZONE): QrSvg {
	const parts: string[] = [];
	matrix.forEach((row, y) => {
		let x = 0;
		while (x < row.length) {
			if (!row[x]) {
				x++;
				continue;
			}
			const start = x;
			while (x < row.length && row[x]) x++;
			parts.push(`M${start + quiet} ${y + quiet}h${x - start}v1h${start - x}z`);
		}
	});
	return { size: matrix.length + quiet * 2, path: parts.join('') };
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/**
 * The address phones should open. When the TV browser is on the laptop itself (localhost) the
 * origin is useless to a phone, so the first LAN URL is used instead.
 */
export function joinBase(origin: string, lanUrls: string[]): string {
	let hostname: string;
	try {
		hostname = new URL(origin).hostname;
	} catch {
		return lanUrls[0] ?? origin;
	}
	return LOOPBACK.has(hostname) && lanUrls.length > 0 ? lanUrls[0] : origin;
}

/** The link in the QR code: opens the sign-up page with the invite code filled in. */
export function joinUrl(base: string, inviteCode: string): string {
	return `${base.replace(/\/+$/, '')}/join?code=${encodeURIComponent(inviteCode)}`;
}
