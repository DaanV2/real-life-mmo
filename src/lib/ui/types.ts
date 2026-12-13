export interface SlotItem {
	name: string;
	/** Image URL for the item icon. */
	icon?: string;
	quantity?: number;
	/** Worn or wielded: draws a marker in the corner. */
	equipped?: boolean;
}

export interface TabItem {
	id: string;
	label: string;
}

export interface TableColumn {
	label: string;
	/** Read out but not shown, e.g. the header above a column of buttons. */
	hidden?: boolean;
}
