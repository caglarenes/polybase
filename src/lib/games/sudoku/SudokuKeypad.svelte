<!-- Sudoku number pad. DOM only: it emits commands on the bus, the canvas reacts. -->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { EventBus } from '#lib/engine/EventBus.ts';
	import { ads } from '#lib/platform/ads.svelte.ts';
	import { haptic } from '#lib/platform/native.ts';
	import type { SudokuEvents } from './events.ts';
	import { sudokuHud } from './hud.svelte.ts';
	import { t } from './messages.ts';

	interface Props {
		bus: EventBus<SudokuEvents>;
		/** A hint costs a rewarded ad. */
		hintNeedsAd: boolean;
		onhint: () => void;
		onnewgame: () => void;
	}

	let { bus, hintNeedsAd, onhint, onnewgame }: Props = $props();

	const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
	const hintLocked = $derived(
		sudokuHud.solved || ads.showing || (hintNeedsAd && !ads.ready.rewarded)
	);
	const locked = $derived(!sudokuHud.selectedEditable || sudokuHud.solved);

	function input(digit: number) {
		bus.emit('sudoku:input', { digit });
		void haptic('tap');
	}

	function erase() {
		bus.emit('sudoku:erase');
		void haptic('tap');
	}
</script>

<div class="mx-auto w-full max-w-xl px-3 pt-1 pb-3 sm:pb-4">
	<div class="grid grid-cols-9 gap-1 sm:gap-1.5 sideways:grid-cols-3">
		{#each digits as digit (digit)}
			{const remaining = $derived(9 - (sudokuHud.digitCounts[digit - 1] ?? 0))}
			<button
				type="button"
				class="flex h-15 touch-manipulation flex-col items-center justify-center rounded-lg border border-rule bg-surface text-2xl leading-none font-semibold transition select-none active:scale-95 active:border-(--game-color) active:bg-(--game-color) active:text-on-tile disabled:pointer-events-none sm:h-16 sideways:h-13 {locked ||
				remaining <= 0
					? 'text-ink/35'
					: 'hover:border-ink'}"
				disabled={locked}
				aria-label={t().write(digit)}
				onclick={() => input(digit)}
			>
				{digit}
				<!-- How many of this digit are still missing. -->
				<span class="mt-1 text-xs font-medium tabular-nums opacity-60">
					{remaining <= 0 ? '✓' : remaining}
				</span>
			</button>
		{/each}
	</div>

	<div class="mt-2 grid grid-cols-3 gap-2">
		<Button disabled={locked} onclick={erase}>{t().erase}</Button>
		<Button disabled={hintLocked} onclick={onhint}>
			{t().hint}
			{#if hintNeedsAd}
				<span class="max-w-full truncate text-xs font-medium">
					{ads.ready.rewarded ? t().watchAd : t().adLoading}
				</span>
			{/if}
		</Button>
		<Button kind="game" onclick={onnewgame}>{t().newGame}</Button>
	</div>
</div>
