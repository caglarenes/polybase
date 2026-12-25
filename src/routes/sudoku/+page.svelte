<script lang="ts">
	import { onDestroy } from 'svelte';
	import { APP_NAME } from '#lib/app.ts';
	import GameStage from '#lib/components/GameStage.svelte';
	import HudBar from '#lib/components/HudBar.svelte';
	import Stat from '#lib/components/Stat.svelte';
	import WinBanner from '#lib/components/WinBanner.svelte';
	import { EventBus } from '#lib/engine/EventBus.ts';
	import SudokuKeypad from '#lib/games/sudoku/SudokuKeypad.svelte';
	import { SudokuController } from '#lib/games/sudoku/SudokuController.ts';
	import type { SudokuEvents } from '#lib/games/sudoku/events.ts';
	import { bindSudokuHud, formatTime, sudokuHud } from '#lib/games/sudoku/hud.svelte.ts';
	import { sudoku } from '#lib/games/sudoku/info.ts';
	import { t } from '#lib/games/sudoku/messages.ts';
	import { ads, showInterstitialAd, showRewardedAd } from '#lib/platform/ads.svelte.ts';
	import { haptic, isNative } from '#lib/platform/native.ts';
	import { purchases } from '#lib/platform/purchases.svelte.ts';

	// Plain constants, not $state: the controller and its Pixi scene stay outside Svelte's reactivity.
	const bus = new EventBus<SudokuEvents>();
	const unbindHud = bindSudokuHud(bus);
	const controller = new SudokuController(bus);

	onDestroy(() => {
		unbindHud();
		bus.clear();
	});

	$effect(() => {
		if (sudokuHud.solved) void haptic('success');
	});

	/** In the apps a hint costs a rewarded ad, until the player removes the ads. The web has none. */
	const hintNeedsAd = $derived(isNative() && !purchases.adsRemoved);

	async function hint() {
		if (hintNeedsAd && !(await showRewardedAd())) return;
		bus.emit('sudoku:hint');
		void haptic('tap');
	}

	/** An ad may only come after a finished puzzle, never when a running one is thrown away. */
	async function newGame() {
		if (ads.showing) return;
		if (sudokuHud.solved) await showInterstitialAd();
		bus.emit('sudoku:new-game');
	}

	const arrows: Record<string, [number, number]> = {
		ArrowUp: [-1, 0],
		ArrowDown: [1, 0],
		ArrowLeft: [0, -1],
		ArrowRight: [0, 1]
	};

	function onKeydown(event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const arrow = arrows[event.key];
		if (/^[1-9]$/.test(event.key)) bus.emit('sudoku:input', { digit: Number(event.key) });
		else if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0')
			bus.emit('sudoku:erase');
		else if (arrow) bus.emit('sudoku:move-selection', { dRow: arrow[0], dCol: arrow[1] });
		else return;
		event.preventDefault();
	}
</script>

<svelte:head>
	<title>{t().title} · {APP_NAME}</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} />

<GameStage {controller} color={sudoku.color} won={sudokuHud.solved}>
	{#snippet header()}
		<HudBar title={t().title}>
			<Stat label={t().time} value={formatTime(sudokuHud.seconds)} />
			<Stat label={t().empty} value={sudokuHud.empty} />
			<Stat label={t().mistakes} value={sudokuHud.conflicts} bad={sudokuHud.conflicts > 0} />
		</HudBar>
	{/snippet}

	{#snippet footer()}
		<SudokuKeypad {bus} {hintNeedsAd} onhint={hint} onnewgame={newGame} />
	{/snippet}

	{#snippet result()}
		<WinBanner
			title={t().solved}
			detail={t().solvedIn(formatTime(sudokuHud.seconds))}
			actionLabel={t().newGame}
			onaction={newGame}
		/>
	{/snippet}
</GameStage>
