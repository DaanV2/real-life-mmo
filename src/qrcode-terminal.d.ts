declare module 'qrcode-terminal' {
	interface Options {
		small?: boolean;
	}
	const qrcode: {
		generate(text: string, options?: Options, callback?: (qr: string) => void): void;
		setErrorLevel(level: 'L' | 'M' | 'Q' | 'H'): void;
	};
	export default qrcode;
}

// The vendored encoder behind qrcode-terminal, used to draw the join QR as SVG without a CDN.
declare module 'qrcode-terminal/vendor/QRCode/index.js' {
	interface QRCodeModel {
		addData(text: string): void;
		make(): void;
		getModuleCount(): number;
		isDark(row: number, col: number): boolean;
	}
	const QRCode: new (typeNumber: number, errorCorrectLevel: number) => QRCodeModel;
	export default QRCode;
}

declare module 'qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel.js' {
	const levels: { L: number; M: number; Q: number; H: number };
	export default levels;
}
