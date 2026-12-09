// Pure validation rules shared by the auth forms and server actions.

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 32;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 256;

export type UsernameError = 'username_length' | 'username_chars';
export type PasswordError = 'password_length';

/** Usernames are case-insensitive: trimmed and lowercased before storage/lookup. */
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

export function validatePassword(raw: unknown): PasswordError | null {
	if (typeof raw !== 'string') return 'password_length';
	if (raw.length < PASSWORD_MIN || raw.length > PASSWORD_MAX) return 'password_length';
	return null;
}
