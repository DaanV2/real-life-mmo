import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os';

type Interfaces = Record<string, NetworkInterfaceInfo[] | undefined>;

/** All non-internal IPv4 addresses, e.g. ['192.168.1.20']. */
export function getLanAddresses(interfaces: Interfaces = networkInterfaces()): string[] {
	const result = new Set<string>();
	for (const list of Object.values(interfaces)) {
		for (const info of list ?? []) {
			const isV4 = info.family === 'IPv4' || (info.family as unknown) === 4;
			if (isV4 && !info.internal) result.add(info.address);
		}
	}
	return [...result];
}

export function getLanUrls(port: number, interfaces?: Interfaces): string[] {
	return getLanAddresses(interfaces).map((address) => `http://${address}:${port}`);
}

/** Prints the URLs players can open on their phones, plus a QR code for the first one. */
export async function logLanUrls(port: number, host: string): Promise<void> {
	const local = `http://localhost:${port}`;
	const lan = host === '0.0.0.0' || host === '::' ? getLanUrls(port) : [`http://${host}:${port}`];

	const lines = ['', '  Real-Life MMO is running', `  Local:   ${local}`];
	for (const url of lan) lines.push(`  Network: ${url}`);
	console.log(lines.join('\n'));

	if (lan.length > 0) {
		try {
			const { default: qrcode } = await import('qrcode-terminal');
			qrcode.generate(lan[0], { small: true }, (qr) => {
				console.log(`\n  Scan to join (${lan[0]}):\n${qr}`);
			});
		} catch {
			// QR code is a nice-to-have; ignore if unavailable.
		}
	}
}
