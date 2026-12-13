import { validatePassword, validateUsername } from '#lib/domain/auth/auth-rules.ts';
import type { FormErrorCode } from '#lib/domain/auth/form-errors.ts';

/** Reads a text field from form data ('' when missing or a file). */
export function formString(data: FormData, name: string): string {
	const value = data.get(name);
	return typeof value === 'string' ? value : '';
}

export interface Credentials {
	username: string;
	password: string;
}

/** Reads and validates username/password (and optional confirmation) from form data. */
export function readCredentials(
	data: FormData,
	{ confirm = false } = {}
): { ok: true; value: Credentials } | { ok: false; error: FormErrorCode; username: string } {
	const username = formString(data, 'username');
	const password = formString(data, 'password');

	const usernameError = validateUsername(username);
	if (usernameError) return { ok: false, error: usernameError, username };
	const passwordError = validatePassword(password);
	if (passwordError) return { ok: false, error: passwordError, username };
	if (confirm && password !== formString(data, 'password_confirm')) {
		return { ok: false, error: 'password_mismatch', username };
	}
	return { ok: true, value: { username, password } };
}
