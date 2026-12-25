import type { Game } from '../index.ts';
import SudokuCover from './SudokuCover.svelte';
import { t } from './messages.ts';

export const sudoku: Game = {
	path: '/sudoku',
	title: () => t().title,
	description: () => t().description,
	color: '#a9b4ff',
	cover: SudokuCover
};
