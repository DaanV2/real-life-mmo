// Host-based CSRF protection.
//
// adapter-node cannot know the public origin when the app is reached through
// varying LAN IPs over plain http (it would assume https://<host>), so SvelteKit's
// own origin check is disabled in vite.config.ts and replaced by this check:
// a state-changing request with a form-like content type must carry an Origin
// header whose host matches the Host header (protocol is ignored). If ORIGIN is
// set, that origin is accepted as well.

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const FORM_CONTENT_TYPES = [
	'application/x-www-form-urlencoded',
	'multipart/form-data',
	'text/plain'
];

export function isFormContentType(contentType: string | null): boolean {
	if (!contentType) return true; // treat missing as form-like (browsers may omit for text/plain)
	const type = contentType.split(';', 1)[0].trim().toLowerCase();
	return FORM_CONTENT_TYPES.includes(type);
}

export function isCrossSiteRequest(
	request: { method: string; headers: Headers },
	extraTrustedOrigin?: string
): boolean {
	if (!UNSAFE_METHODS.has(request.method.toUpperCase())) return false;
	if (!isFormContentType(request.headers.get('content-type'))) return false;

	const origin = request.headers.get('origin');
	const host = request.headers.get('host');
	if (!origin || !host) return true;
	if (extraTrustedOrigin && origin === extraTrustedOrigin.replace(/\/$/, '')) return false;

	try {
		return new URL(origin).host.toLowerCase() !== host.toLowerCase();
	} catch {
		return true;
	}
}
