/**
 * Pure Sudoku rules: generation (unique solution), conflict detection. No rendering, no DOM.
 * A grid is 81 numbers in row-major order, 0 = empty.
 */

export type Grid = number[];

export const SIZE = 9;
export const CELLS = 81;
const ALL_DIGITS = 0b11_1111_1110; // bits 1..9

export const rowOf = (i: number): number => Math.floor(i / SIZE);
export const colOf = (i: number): number => i % SIZE;
export const boxOf = (i: number): number =>
	Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

function popcount(mask: number): number {
	let n = 0;
	while (mask) {
		mask &= mask - 1;
		n++;
	}
	return n;
}

function shuffle<T>(items: T[], random: () => number): T[] {
	for (let i = items.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[items[i], items[j]] = [items[j]!, items[i]!];
	}
	return items;
}

/**
 * Backtracking solver with bitmasks and "fewest candidates first".
 * Stops after `limit` solutions; `onSolution` receives each solved grid.
 */
function search(
	grid: Grid,
	limit: number,
	random: (() => number) | null,
	onSolution?: (solved: Grid) => void
): number {
	const g = grid.slice();
	const rows = new Uint16Array(SIZE);
	const cols = new Uint16Array(SIZE);
	const boxes = new Uint16Array(SIZE);

	for (let i = 0; i < CELLS; i++) {
		const v = g[i]!;
		if (!v) continue;
		const bit = 1 << v;
		const r = rowOf(i);
		const c = colOf(i);
		const b = boxOf(i);
		if ((rows[r]! | cols[c]! | boxes[b]!) & bit) return 0; // already invalid
		rows[r]! |= bit;
		cols[c]! |= bit;
		boxes[b]! |= bit;
	}

	let found = 0;

	const step = (): boolean => {
		let best = -1;
		let bestMask = 0;
		let bestCount = 10;
		for (let i = 0; i < CELLS; i++) {
			if (g[i]) continue;
			const mask = ALL_DIGITS & ~(rows[rowOf(i)]! | cols[colOf(i)]! | boxes[boxOf(i)]!);
			const count = popcount(mask);
			if (count === 0) return false;
			if (count < bestCount) {
				best = i;
				bestMask = mask;
				bestCount = count;
				if (count === 1) break;
			}
		}

		if (best === -1) {
			found++;
			onSolution?.(g.slice());
			return found >= limit;
		}

		const digits: number[] = [];
		for (let d = 1; d <= SIZE; d++) if (bestMask & (1 << d)) digits.push(d);
		if (random) shuffle(digits, random);

		const r = rowOf(best);
		const c = colOf(best);
		const b = boxOf(best);
		for (const d of digits) {
			const bit = 1 << d;
			g[best] = d;
			rows[r]! |= bit;
			cols[c]! |= bit;
			boxes[b]! |= bit;
			if (step()) return true;
			rows[r]! &= ~bit;
			cols[c]! &= ~bit;
			boxes[b]! &= ~bit;
		}
		g[best] = 0;
		return false;
	};

	step();
	return found;
}

export function countSolutions(grid: Grid, limit = 2): number {
	return search(grid, limit, null);
}

export function createSolvedGrid(random: () => number = Math.random): Grid {
	let solved: Grid = [];
	search(
		Array.from({ length: CELLS }, () => 0),
		1,
		random,
		(g) => (solved = g)
	);
	return solved;
}

export interface Puzzle {
	puzzle: Grid;
	solution: Grid;
}

/** Removes up to `holes` clues while the puzzle keeps exactly one solution. */
export function generatePuzzle(holes = 46, random: () => number = Math.random): Puzzle {
	const solution = createSolvedGrid(random);
	const puzzle = solution.slice();
	let removed = 0;

	for (const i of shuffle([...Array(CELLS).keys()], random)) {
		if (removed >= holes) break;
		const keep = puzzle[i]!;
		puzzle[i] = 0;
		if (countSolutions(puzzle, 2) === 1) removed++;
		else puzzle[i] = keep;
	}

	return { puzzle, solution };
}

/** Marks every filled cell that repeats a digit in its row, column or box. */
export function findConflicts(grid: Grid): Uint8Array {
	const flags = new Uint8Array(CELLS);
	const mark = (cells: number[]) => {
		const seen = new Map<number, number[]>();
		for (const i of cells) {
			const v = grid[i]!;
			if (!v) continue;
			const list = seen.get(v);
			if (list) list.push(i);
			else seen.set(v, [i]);
		}
		for (const list of seen.values()) {
			if (list.length > 1) for (const i of list) flags[i] = 1;
		}
	};

	for (let n = 0; n < SIZE; n++) {
		const row: number[] = [];
		const col: number[] = [];
		const box: number[] = [];
		for (let k = 0; k < SIZE; k++) {
			row.push(n * SIZE + k);
			col.push(k * SIZE + n);
			box.push((Math.floor(n / 3) * 3 + Math.floor(k / 3)) * SIZE + (n % 3) * 3 + (k % 3));
		}
		mark(row);
		mark(col);
		mark(box);
	}
	return flags;
}

/** Whether two cells share a row, a column or a box. */
export function sameUnit(a: number, b: number): boolean {
	return rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b);
}
