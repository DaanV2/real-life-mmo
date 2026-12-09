/** Returns the trimmed value, or undefined when unset/blank. */
export function optionalString(value: string | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

/** Builds a parser for a positive integer env var with a default. */
export function positiveInt(name: string, fallback: number) {
	return (value: string | undefined): number => {
		const raw = optionalString(value);
		if (raw === undefined) return fallback;
		const parsed = Number(raw);
		if (!Number.isInteger(parsed) || parsed <= 0) {
			throw new Error(`${name} must be a positive integer, got "${raw}"`);
		}
		return parsed;
	};
}
