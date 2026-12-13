// Campaign invite codes: short, easy to read aloud and type on a phone.

/** No 0/O, 1/I/L: characters that are easy to confuse on a TV or in handwriting. */
export const INVITE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const INVITE_LENGTH = 6;

/** Random code from INVITE_ALPHABET (rejection sampling, so every character is equally likely). */
export function generateInviteCode(length = INVITE_LENGTH): string {
	const limit = 256 - (256 % INVITE_ALPHABET.length);
	let code = '';
	while (code.length < length) {
		for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
			if (byte < limit && code.length < length)
				code += INVITE_ALPHABET[byte % INVITE_ALPHABET.length];
		}
	}
	return code;
}

/** Uppercases and strips spaces/dashes so "abc-234" matches "ABC234". */
export function normalizeInviteCode(raw: string): string {
	return raw.toUpperCase().replace(/[\s-]/g, '');
}

/** Groups a code for display: "ABC234" → "ABC-234". */
export function formatInviteCode(code: string): string {
	return code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code;
}
