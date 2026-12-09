import type { NetworkInterfaceInfo } from 'node:os';
import { describe, expect, it } from 'vitest';
import { getLanAddresses, getLanUrls } from './lan';

function iface(address: string, family: 'IPv4' | 'IPv6', internal = false): NetworkInterfaceInfo {
	return { address, family, internal, netmask: '', mac: '', cidr: null } as NetworkInterfaceInfo;
}

describe('LAN addresses', () => {
	const interfaces = {
		lo: [iface('127.0.0.1', 'IPv4', true)],
		eth0: [iface('192.168.1.20', 'IPv4'), iface('fe80::1', 'IPv6')],
		wlan0: [iface('10.0.0.5', 'IPv4')]
	};

	it('returns external IPv4 addresses only', () => {
		expect(getLanAddresses(interfaces)).toEqual(['192.168.1.20', '10.0.0.5']);
	});

	it('builds http URLs with the port', () => {
		expect(getLanUrls(3000, interfaces)).toEqual([
			'http://192.168.1.20:3000',
			'http://10.0.0.5:3000'
		]);
	});
});
