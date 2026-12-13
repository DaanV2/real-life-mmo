import { m } from '#lib/paraglide/messages.js';

/** Error codes returned by the auth form actions. */
export type FormErrorCode =
	| 'username_length'
	| 'username_chars'
	| 'password_length'
	| 'password_mismatch'
	| 'invalid_credentials'
	| 'setup_done'
	| 'campaign_name'
	| 'template_invalid'
	| 'campaign_missing'
	| 'signup_mode_invalid'
	| 'tv_panel_invalid'
	| 'name_length'
	| 'name_chars'
	| 'name_taken'
	| 'invite_invalid'
	| 'signup_closed'
	| 'no_campaign';

const messages: Record<FormErrorCode, () => string> = {
	username_length: m.error_username_length,
	username_chars: m.error_username_chars,
	password_length: m.error_password_length,
	password_mismatch: m.error_password_mismatch,
	invalid_credentials: m.error_invalid_credentials,
	setup_done: m.error_setup_done,
	campaign_name: m.error_campaign_name,
	template_invalid: m.error_template_invalid,
	campaign_missing: m.error_campaign_missing,
	signup_mode_invalid: m.error_signup_mode_invalid,
	tv_panel_invalid: m.error_tv_panel_invalid,
	name_length: m.error_name_length,
	name_chars: m.error_name_chars,
	name_taken: m.error_name_taken,
	invite_invalid: m.error_invite_invalid,
	signup_closed: m.signup_closed,
	no_campaign: m.signup_no_campaign
};

/** Translates an error code from a form action into a localized message. */
export function formErrorMessage(code: FormErrorCode | undefined | null): string | null {
	return code ? messages[code]() : null;
}
