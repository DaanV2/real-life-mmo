// Pure validation rules shared by the auth forms and server actions.

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 32;
export const CHARACTER_NAME_MIN = 2;
export const CHARACTER_NAME_MAX = 32;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 256;

export type UsernameError = 'username_length' | 'username_chars';
export type CharacterNameError = 'name_length' | 'name_chars';
export type PasswordError = 'password_length';

/** Staff usernames are case-insensitive: trimmed and lowercased before storage/lookup. */
export function normalizeUsername(raw: string): string {
	return raw.trim().toLowerCase();
}

export function validateUsername(raw: unknown): UsernameError | null {
	if (typeof raw !== 'string') return 'username_length';
	const name = normalizeUsername(raw);
	if (name.length < USERNAME_MIN || name.length > USERNAME_MAX) return 'username_length';
	if (!/^[a-z0-9_-]+$/.test(name)) return 'username_chars';
	return null;
}

/** Character name as shown: NFC, trimmed, inner whitespace collapsed ("Aria  Dawn" → "Aria Dawn"). */
export function cleanCharacterName(raw: string): string {
	return raw.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** Login key for a character name: case-insensitive, so "Aria" and "aria" are the same character. */
export function normalizeCharacterName(raw: string): string {
	return cleanCharacterName(raw).toLowerCase();
}

/** Any letters, numbers, spaces and punctuation ("O'Brien", "Zeke the 3rd"); no control characters. */
export function validateCharacterName(raw: unknown): CharacterNameError | null {
	if (typeof raw !== 'string') return 'name_length';
	const name = cleanCharacterName(raw);
	const length = [...name].length;
	if (length < CHARACTER_NAME_MIN || length > CHARACTER_NAME_MAX) return 'name_length';
	if (/\p{C}/u.test(name)) return 'name_chars';
	return null;
}

export function validatePassword(raw: unknown): PasswordError | null {
	if (typeof raw !== 'string') return 'password_length';
	if (raw.length < PASSWORD_MIN || raw.length > PASSWORD_MAX) return 'password_length';
	return null;
}

/**
 * Whether an account may use the app right now. Staff (no campaign) always may; characters only
 * while their campaign is the active one, so switching campaigns signs the other players out.
 */
export function canUseActiveCampaign(
	user: { role: string; campaignId: string | null },
	activeCampaignId: string | null
): boolean {
	if (user.campaignId === null) return user.role !== 'player';
	return user.campaignId === activeCampaignId;
}
