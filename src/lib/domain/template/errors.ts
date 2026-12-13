import { m } from '#lib/paraglide/messages.js';
import type { TemplateError } from '#lib/domain/template/custom.ts';

export type TemplateActionError = TemplateError | 'in_use' | 'missing';

const messages: Record<TemplateActionError, () => string> = {
	invalid: m.error_tpl_invalid,
	name: m.error_tpl_name,
	label: m.error_tpl_label,
	too_long: m.error_tpl_too_long,
	too_many: m.error_tpl_too_many,
	empty: m.error_tpl_empty,
	range: m.error_tpl_range,
	key: m.error_tpl_key,
	in_use: m.error_tpl_in_use,
	missing: m.error_tpl_missing
};

export function templateErrorMessage(code: TemplateActionError | null | undefined): string | null {
	return code ? messages[code]() : null;
}
