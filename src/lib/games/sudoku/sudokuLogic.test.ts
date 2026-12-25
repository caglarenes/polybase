import { describe, expect, it } from 'vite-plus/test';
import { CELLS, countSolutions, findConflicts, generatePuzzle, sameUnit } from './sudokuLogic.ts';

/** The same numbers every time, so a failing test fails again. */
function seeded(seed: number): () => number {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 2 ** 32;
	};
}

describe('generatePuzzle', () => {
	const seeds = [1, 2, 3, 4, 5];

	it.each(seeds)('has exactly one solution (seed %i)', (seed) => {
		const { puzzle } = generatePuzzle(46, seeded(seed));
		expect(countSolutions(puzzle, 2)).toBe(1);
	});

	it.each(seeds)('only shows digits of its solution (seed %i)', (seed) => {
		const { puzzle, solution } = generatePuzzle(46, seeded(seed));
		expect(solution).toHaveLength(CELLS);
		expect(findConflicts(solution)).not.toContain(1);
		for (const [i, digit] of puzzle.entries()) if (digit) expect(digit).toBe(solution[i]);
	});

	it('never removes more digits than asked', () => {
		const { puzzle } = generatePuzzle(20, seeded(1));
		expect(puzzle.filter((digit) => digit === 0)).toHaveLength(20);
	});
});

describe('findConflicts', () => {
	const clashes = (cells: Record<number, number>) => {
		const flags = findConflicts(Array.from({ length: CELLS }, (_, i) => cells[i] ?? 0));
		return [...flags.keys()].filter((i) => flags[i]);
	};

	it('marks both cells in a row, a column and a box', () => {
		expect(clashes({ 0: 5, 8: 5 })).toEqual([0, 8]);
		expect(clashes({ 0: 5, 72: 5 })).toEqual([0, 72]);
		expect(clashes({ 0: 5, 20: 5 })).toEqual([0, 20]);
	});

	it('leaves other digits and unrelated cells alone', () => {
		expect(clashes({ 0: 5, 8: 6, 40: 5 })).toEqual([]);
	});
});

it('knows which cells see each other', () => {
	expect(sameUnit(0, 8)).toBe(true);
	expect(sameUnit(0, 72)).toBe(true);
	expect(sameUnit(0, 20)).toBe(true);
	expect(sameUnit(0, 40)).toBe(false);
});
