import QRCode from 'qrcode-terminal/vendor/QRCode/index.js';
import levels from 'qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel.js';
import { matrixToSvg, type QrSvg } from '#lib/platform/qr.ts';

/** Encodes text as an SVG-ready QR code. Works offline: the encoder ships with qrcode-terminal. */
export function qrSvg(text: string): QrSvg {
	const qr = new QRCode(-1, levels.M);
	qr.addData(text);
	qr.make();
	const count = qr.getModuleCount();
	const matrix = Array.from({ length: count }, (_, row) =>
		Array.from({ length: count }, (_, col) => qr.isDark(row, col))
	);
	return matrixToSvg(matrix);
}
