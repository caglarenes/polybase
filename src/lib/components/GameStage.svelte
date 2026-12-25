<!--
	Hosts one PixiController: full-screen canvas underneath, Svelte HUD on top.
	The controller is a plain class instance (never $state). It is created by the page,
	initialised here on mount and destroyed on unmount, so leaving a route frees the GPU context.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import type { PixiController } from '#lib/engine/PixiController.ts';
	import { t } from '#lib/messages.ts';
	import { ads } from '#lib/platform/ads.svelte.ts';
	import { engineHud } from '#lib/state/engine.svelte.ts';
	import { theme } from '#lib/state/theme.svelte.ts';

	interface Props {
		controller: PixiController;
		/** The game's colour (src/lib/games/<game>/info.ts); buttons use it as --game-color. */
		color: string;
		header?: Snippet;
		footer?: Snippet;
		/** The game is won: `result` takes the footer's place, and the playfield stays where it is. */
		won?: boolean;
		result?: Snippet;
		/** Small hint over the playfield, e.g. "drag to rotate". */
		hint?: string;
	}

	let { controller, color, header, footer, won = false, result, hint }: Props = $props();

	let host: HTMLDivElement;
	let playfield: HTMLDivElement;
	let status = $state<'loading' | 'ready' | 'error'>('loading');
	let errorMessage = $state('');

	// Before onMount below, so the first frame already has the right colours.
	$effect.pre(() => controller.setTheme(theme.current));
	$effect(() => controller.setPaused(ads.showing));

	onMount(() => {
		// Exact physical pixel size of the canvas host, when the browser reports it.
		let devicePixels: { width: number; height: number } | null = null;

		const measure = () => {
			const dpr = window.devicePixelRatio || 1;
			const box = host.getBoundingClientRect();
			// CSS size = physical pixels / DPR, so Pixi's backing store (CSS size x DPR) lands exactly
			// on the screen's pixel grid even at fractional DPRs (1.25, 1.5, 2.8125...).
			// Device emulation in the browser's dev tools reports pixels of the real monitor, not of the
			// emulated phone, so a size that is off by more than rounding is ignored.
			const exact = devicePixels && Math.abs(devicePixels.width / dpr - box.width) < 1;
			const width = exact ? devicePixels!.width / dpr : box.width;
			const height = exact ? devicePixels!.height / dpr : box.height;
			const rect = playfield.getBoundingClientRect();
			controller.resize(
				{ width, height, resolution: dpr },
				{ x: rect.left, y: rect.top, width: rect.width, height: rect.height }
			);
		};

		// Window size, orientation, DPR and HUD height changes all end up here.
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				if (entry.target !== host) continue;
				const size = entry.devicePixelContentBoxSize?.[0];
				devicePixels = size ? { width: size.inlineSize, height: size.blockSize } : null;
			}
			measure();
		});
		try {
			observer.observe(host, { box: 'device-pixel-content-box' });
		} catch {
			observer.observe(host); // Safari: no device-pixel-content-box (its DPRs are integers anyway)
		}
		observer.observe(playfield);

		// devicePixelRatio changes (zoom, moving to another monitor) don't resize elements.
		let dprQuery: MediaQueryList | null = null;
		const watchDpr = () => {
			dprQuery?.removeEventListener('change', onDprChange);
			dprQuery = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
			dprQuery.addEventListener('change', onDprChange);
		};
		const onDprChange = () => {
			measure();
			watchDpr();
		};
		watchDpr();
		measure();

		controller
			.init(host)
			.then(() => {
				if (controller.destroyed) return;
				status = 'ready';
				measure();
			})
			.catch((error: unknown) => {
				status = 'error';
				errorMessage = error instanceof Error ? error.message : String(error);
				engineHud.lastError = errorMessage;
				console.error(error);
			});

		return () => {
			observer.disconnect();
			dprQuery?.removeEventListener('change', onDprChange);
			controller.destroy();
		};
	});
</script>

<!-- Game layer: full-screen canvas. touch-none stops the browser from scrolling/zooming on drag. -->
<div
	bind:this={host}
	class="fixed inset-0 touch-none overflow-hidden bg-paper select-none"
	aria-hidden="true"
></div>

<!--
	HUD layer: lets pointer events through to the canvas except on its own controls.
	Header, playfield and footer are stacked; on a phone held sideways the playfield takes the full
	height on the left, with the header and footer in a column on its right.
-->
<div
	style:--game-color={color}
	class="pointer-events-none fixed inset-0 flex flex-col p-safe text-ink select-none sideways:grid sideways:grid-cols-[1fr_22rem] sideways:grid-rows-[auto_1fr]"
>
	{#if header}
		<div class="pointer-events-auto shrink-0 sideways:col-start-2">{@render header()}</div>
	{/if}

	<div
		bind:this={playfield}
		class="relative min-h-0 flex-1 sideways:col-start-1 sideways:row-span-2 sideways:row-start-1"
	>
		{#if hint && status === 'ready'}
			<p
				class="absolute inset-x-0 bottom-1 px-4 text-center text-sm text-balance text-ink-soft sideways:hidden"
			>
				{hint}
			</p>
		{/if}
	</div>

	{#if footer}
		<div class="pointer-events-auto grid shrink-0 items-end sideways:col-start-2 sideways:self-end">
			<div class="col-start-1 row-start-1 {won && result ? 'invisible' : ''}">
				{@render footer()}
			</div>
			{#if won && result}
				<div class="col-start-1 row-start-1">{@render result()}</div>
			{/if}
		</div>
	{/if}
</div>

{#if status === 'loading'}
	<div class="pointer-events-none fixed inset-0 grid place-items-center">
		<div
			class="size-10 animate-spin rounded-full border-4 border-rule border-t-ink"
			role="status"
			aria-label={t().loading}
		></div>
	</div>
{:else if status === 'error'}
	<div class="fixed inset-0 grid place-items-center p-6 text-ink" role="alert">
		<div class="max-w-sm rounded-2xl border-2 border-bad bg-surface p-5">
			<p class="font-semibold">{t().engineFailed}</p>
			<p class="mt-1 text-sm break-words text-ink-soft">{errorMessage}</p>
		</div>
	</div>
{/if}
