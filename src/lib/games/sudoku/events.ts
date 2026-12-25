export interface SudokuSnapshot {
	empty: number;
	conflicts: number;
	solved: boolean;
	hasSelection: boolean;
	/** The selected cell exists and is not a given clue. */
	selectedEditable: boolean;
	/** How many of each digit 1..9 are on the board (index 0 = digit 1). */
	digitCounts: number[];
}

export interface SudokuEvents {
	// HUD -> engine
	'sudoku:input': { digit: number };
	'sudoku:erase': void;
	/** Fills in one correct digit: the selected cell if it needs one, otherwise a random one. */
	'sudoku:hint': void;
	'sudoku:new-game': void;
	'sudoku:move-selection': { dRow: number; dCol: number };
	// engine -> HUD
	'sudoku:state': SudokuSnapshot;
	'sudoku:time': { seconds: number };
}
