<script lang="ts">
	interface Props {
		/** Side of the module grid, from `qrSvg()`. */
		size: number;
		/** SVG path of the dark modules. */
		path: string;
		/** What scanning it does, e.g. "QR code that opens http://…". */
		label: string;
		class?: string;
	}

	let { size, path, label, class: cls }: Props = $props();
</script>

<svg
	class={cls}
	viewBox="0 0 {size} {size}"
	role="img"
	aria-label={label}
	shape-rendering="crispEdges"
>
	<rect width={size} height={size} />
	<path d={path} />
</svg>

<style>
	/* In CSS, not `fill` attributes: var() is not honoured there by every browser. */
	rect {
		fill: var(--color-qr-light);
	}

	path {
		fill: var(--color-qr-dark);
	}
</style>
