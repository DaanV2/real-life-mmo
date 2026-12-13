// Preloaded into the demo server (`--import`) so the committed README images show a made-up LAN
// address, in text and in the QR codes, instead of the address of whoever ran `npm run demo`.
import os from 'node:os';
import { syncBuiltinESMExports } from 'node:module';

os.networkInterfaces = () => ({
	'Wi-Fi': [
		{
			address: '192.168.1.20',
			netmask: '255.255.255.0',
			family: 'IPv4',
			mac: '00:00:00:00:00:00',
			internal: false,
			cidr: '192.168.1.20/24'
		}
	]
});
syncBuiltinESMExports();
