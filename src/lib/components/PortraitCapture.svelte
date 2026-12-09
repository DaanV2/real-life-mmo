<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/ui/index.ts';
	import { PIXEL_GRID, coverOffsetLimit, cropRect } from './portrait-crop';

	interface Props {
		/** URL of the saved portrait, if any. */
		current: string | null;
		/** Called with the new URL after a successful upload. */
		onsaved?: (url: string) => void;
	}

	let { current, onsaved }: Props = $props();

	/** Square output size: big enough for the TV, small enough to upload fast over Wi-Fi. */
	const OUTPUT = 512;
	/** On-screen crop viewport (CSS px). */
	const VIEW = 256;

	let source = $state<ImageBitmap | null>(null);
	let zoom = $state(1);
	let offset = $state({ x: 0, y: 0 });
	let pixelate = $state(false);
	let busy = $state(false);
	let error = $state<string | null>(null);
	let canvas = $state<HTMLCanvasElement>();

	// Opening the camera works over plain http (no secure context needed): the capture attribute
	// hands off to the phone's camera app. Laptops fall back to a file picker.
	async function load(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		error = null;
		try {
			// imageOrientation applies the photo's EXIF rotation (phones store portraits sideways).
			source = await createImageBitmap(file, { imageOrientation: 'from-image' });
			zoom = 1;
			offset = { x: 0, y: 0 };
		} catch {
			error = m.portrait_error_read();
		}
	}

	function draw(target: HTMLCanvasElement, size: number) {
		if (!source) return;
		const ctx = target.getContext('2d');
		if (!ctx) return;
		const rect = cropRect(source.width, source.height, VIEW, zoom, offset);
		if (pixelate) {
			// Downscale to a coarse grid, then scale up without smoothing for chunky pixels.
			const small = new OffscreenCanvas(PIXEL_GRID, PIXEL_GRID);
			const sctx = small.getContext('2d')!;
			sctx.drawImage(source, rect.x, rect.y, rect.size, rect.size, 0, 0, PIXEL_GRID, PIXEL_GRID);
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(small, 0, 0, size, size);
		} else {
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(source, rect.x, rect.y, rect.size, rect.size, 0, 0, size, size);
		}
	}

	$effect(() => {
		// Re-render the preview whenever the crop changes.
		void [source, zoom, offset.x, offset.y, pixelate];
		if (!canvas || !source) return;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = Math.round(VIEW * dpr);
		canvas.height = Math.round(VIEW * dpr);
		draw(canvas, canvas.width);
	});

	function clampOffset(x: number, y: number) {
		if (!source) return { x: 0, y: 0 };
		const limit = coverOffsetLimit(source.width, source.height, VIEW, zoom);
		return {
			x: Math.max(-limit.x, Math.min(limit.x, x)),
			y: Math.max(-limit.y, Math.min(limit.y, y))
		};
	}

	$effect(() => {
		// Zooming out can leave the image off-centre; pull it back inside the viewport.
		// Only `zoom` (and `source`, inside clampOffset) are tracked: reading `offset` here too
		// would re-run this effect on its own write.
		const next = clampOffset(...untrack(() => [offset.x, offset.y] as const));
		untrack(() => {
			if (next.x !== offset.x || next.y !== offset.y) offset = next;
		});
	});

	let drag: { id: number; x: number; y: number; start: { x: number; y: number } } | null = null;

	function pointerdown(event: PointerEvent) {
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: { ...offset } };
	}

	function pointermove(event: PointerEvent) {
		if (!drag || drag.id !== event.pointerId) return;
		offset = clampOffset(
			drag.start.x + event.clientX - drag.x,
			drag.start.y + event.clientY - drag.y
		);
	}

	function keydown(event: KeyboardEvent) {
		const step = event.shiftKey ? 32 : 8;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [step, 0],
			ArrowRight: [-step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		offset = clampOffset(offset.x + move[0], offset.y + move[1]);
	}

	async function save() {
		if (!source) return;
		busy = true;
		error = null;
		try {
			const out = document.createElement('canvas');
			out.width = OUTPUT;
			out.height = OUTPUT;
			draw(out, OUTPUT);
			// WebP where the browser can encode it; otherwise toBlob falls back to PNG.
			const blob = await new Promise<Blob | null>((resolve) =>
				out.toBlob(resolve, 'image/webp', 0.9)
			);
			if (!blob) throw new Error('encode failed');

			const body = new FormData();
			body.append('portrait', blob, 'portrait');
			const response = await fetch('/api/portrait', { method: 'POST', body });
			if (!response.ok) throw new Error(await response.text());
			const { url } = (await response.json()) as { url: string };
			source.close();
			source = null;
			onsaved?.(url);
		} catch {
			error = m.portrait_error_upload();
		} finally {
			busy = false;
		}
	}

	function cancel() {
		source?.close();
		source = null;
	}
</script>

<div class="portrait">
	{#if source}
		<!-- Focusable: dragging and the arrow keys move the image inside the crop square. -->
		<canvas
			bind:this={canvas}
			class="portrait__crop"
			style:width="{VIEW}px"
			style:height="{VIEW}px"
			tabindex="0"
			aria-label={m.portrait_crop_label()}
			aria-describedby="portrait-crop-hint"
			onpointerdown={pointerdown}
			onpointermove={pointermove}
			onpointerup={() => (drag = null)}
			onpointercancel={() => (drag = null)}
			onkeydown={keydown}
		></canvas>
		<p class="hint" id="portrait-crop-hint">{m.portrait_crop_hint()}</p>
		<label class="portrait__control">
			{m.portrait_zoom()}
			<input type="range" min="1" max="4" step="0.01" bind:value={zoom} />
		</label>
		<label class="portrait__toggle">
			<input type="checkbox" bind:checked={pixelate} />
			{m.portrait_pixelate()}
		</label>
		<div class="portrait__actions">
			<Button onclick={save} disabled={busy}>{m.portrait_save()}</Button>
			<Button variant="ghost" onclick={cancel} disabled={busy}>{m.portrait_cancel()}</Button>
		</div>
	{:else}
		<div class="portrait__frame">
			{#if current}
				<img src={current} alt={m.portrait_current()} width="160" height="160" />
			{:else}
				<span class="portrait__empty" aria-hidden="true">?</span>
			{/if}
		</div>
		<div class="portrait__actions">
			<label class="btn-like">
				{m.portrait_take_photo()}
				<input
					class="visually-hidden"
					type="file"
					accept="image/*"
					capture="user"
					onchange={load}
				/>
			</label>
			<label class="btn-like btn-like--secondary">
				{m.portrait_choose_file()}
				<input class="visually-hidden" type="file" accept="image/*" onchange={load} />
			</label>
		</div>
	{/if}
	{#if error}<p class="form-error" role="alert">{error}</p>{/if}
</div>

<style>
	.portrait {
		display: grid;
		justify-items: center;
		gap: var(--space-3);
	}

	.portrait__frame,
	.portrait__crop {
		background: var(--color-surface-sunken);
		box-shadow:
			calc(var(--px) * -1) 0 0 0 var(--color-border),
			var(--px) 0 0 0 var(--color-border),
			0 calc(var(--px) * -1) 0 0 var(--color-border),
			0 var(--px) 0 0 var(--color-border);
	}

	.portrait__frame {
		display: grid;
		place-items: center;
		width: 160px;
		height: 160px;
	}

	.portrait__frame img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.portrait__empty {
		font-family: var(--font-pixel);
		font-size: var(--text-2xl);
		color: var(--color-text-dim);
	}

	.portrait__crop {
		max-width: 100%;
		touch-action: none;
		cursor: grab;
	}

	.portrait__crop:active {
		cursor: grabbing;
	}

	.portrait__control {
		width: min(100%, 256px);
	}

	.portrait__toggle {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		text-transform: none;
	}

	.portrait__actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-3);
	}

	/* File inputs can't be styled, so the label looks like a Button. */
	.btn-like {
		display: inline-grid;
		place-items: center;
		min-height: var(--tap-target);
		padding: var(--space-2) var(--space-4);
		background: var(--color-accent);
		color: var(--color-text-inverse);
		font-family: var(--font-pixel);
		font-size: var(--text-sm);
		letter-spacing: 0.04em;
		text-transform: uppercase;
		cursor: pointer;
		box-shadow:
			inset calc(var(--px) * -1) calc(var(--px) * -1) 0 0 var(--color-accent-dark),
			0 var(--px) 0 0 var(--color-border-dark);
	}

	.btn-like--secondary {
		background: var(--color-surface-2);
		color: var(--color-text);
		box-shadow:
			inset calc(var(--px) * -1) calc(var(--px) * -1) 0 0 var(--color-border-dark),
			0 var(--px) 0 0 var(--color-border-dark);
	}

	.btn-like:focus-within {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
