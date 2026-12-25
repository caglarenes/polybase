import type { EventBus } from '#lib/engine/EventBus.ts';
import type { SudokuEvents, SudokuSnapshot } from './events.ts';

type SudokuHud = SudokuSnapshot & { seconds: number };

const initial = (): SudokuHud => ({
	empty: 0,
	conflicts: 0,
	solved: false,
	hasSelection: false,
	selectedEditable: false,
	digitCounts: [0, 0, 0, 0, 0, 0, 0, 0, 0],
	seconds: 0
});

/** What the Sudoku HUD shows: plain values copied from the bus, never Pixi objects. */
export const sudokuHud = $state<SudokuHud>(initial());

/** Connects a Sudoku bus to `sudokuHud`. Returns the unsubscribe function. */
export function bindSudokuHud(bus: EventBus<SudokuEvents>): () => void {
	Object.assign(sudokuHud, initial());
	const offs = [
		bus.on('sudoku:state', (snapshot) => Object.assign(sudokuHud, snapshot)),
		bus.on('sudoku:time', ({ seconds }) => (sudokuHud.seconds = seconds))
	];
	return () => offs.forEach((off) => off());
}

export function formatTime(totalSeconds: number): string {
	const m = Math.floor(totalSeconds / 60);
	const s = totalSeconds % 60;
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
