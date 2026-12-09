<script lang="ts">
	import { iconPixels, type IconName } from './pixel-icons';

	interface Props {
		name: IconName;
		size?: number;
	}

	let { name, size = 24 }: Props = $props();

	const pixels = $derived(iconPixels(name));
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 8 8"
	shape-rendering="crispEdges"
	aria-hidden="true"
	fill="currentColor"
>
	{#each pixels as [x, y] (`${x},${y}`)}
		<rect {x} {y} width="1" height="1" />
	{/each}
</svg>
