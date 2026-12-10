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
