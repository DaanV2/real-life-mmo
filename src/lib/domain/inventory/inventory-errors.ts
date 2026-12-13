import { m } from '#lib/paraglide/messages.js';
import type { InventoryError } from './inventory';

const messages: Record<InventoryError, () => string> = {
	item_name: m.error_item_name,
	item_description: m.error_item_description,
	item_icon: m.error_item_icon,
	item_exists: m.error_item_exists,
	item_missing: m.error_item_missing,
	quantity: m.error_quantity,
	coin_amount: m.error_coin_amount,
	currency_name: m.error_currency_name,
	currency_value: m.error_currency_value,
	currency_exists: m.error_currency_exists,
	currency_missing: m.error_currency_missing,
	item_locked: m.error_item_locked,
	not_enough: m.error_not_enough,
	character_missing: m.error_character_missing,
	trade_missing: m.error_trade_missing,
	trade_partner: m.error_trade_partner,
	trade_busy: m.error_trade_busy,
	trade_not_locked: m.error_trade_not_locked,
	trade_empty: m.error_trade_empty,
	trade_failed: m.error_trade_failed
};

/** Localized message for an inventory or trade error code. */
export function inventoryErrorMessage(code: InventoryError | undefined | null): string | null {
	return code ? messages[code]() : null;
}
