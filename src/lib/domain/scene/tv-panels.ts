// The parts of the TV board the GM can hide. Pure so they can be unit tested.

export const TV_PANELS = ['scene', 'party', 'qr', 'initiative'] as const;
export type TvPanel = (typeof TV_PANELS)[number];

export function isTvPanel(value: string): value is TvPanel {
	return (TV_PANELS as readonly string[]).includes(value);
}
