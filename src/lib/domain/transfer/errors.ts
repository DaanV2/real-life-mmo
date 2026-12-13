import { m } from '#lib/paraglide/messages.js';

export type TransferError =
	| { code: 'data_file' | 'data_not_export' | 'data_version' | 'data_csv_header' }
	| { code: 'data_too_large'; max: number }
	| { code: 'data_invalid'; where: string }
	| { code: 'data_csv_row'; row: number };

export function transferErrorMessage(error: TransferError): string {
	switch (error.code) {
		case 'data_file':
			return m.error_data_file();
		case 'data_too_large':
			return m.error_data_too_large({ max: error.max });
		case 'data_not_export':
			return m.error_data_not_export();
		case 'data_version':
			return m.error_data_version();
		case 'data_invalid':
			return m.error_data_invalid({ where: error.where });
		case 'data_csv_header':
			return m.error_data_csv_header();
		case 'data_csv_row':
			return m.error_data_csv_row({ row: error.row });
	}
}
