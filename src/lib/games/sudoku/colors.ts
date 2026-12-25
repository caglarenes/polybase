import type { Theme } from '#lib/engine/theme.ts';

/** The board on the canvas in both modes. The lobby cover always shows the light one. */
export const PALETTES = {
	light: {
		board: '#fdfdfb',
		peer: '#e7e9ff', // same row / column / box as the selection
		sameDigit: '#c3c9ff',
		selected: '#5b63f0',
		conflict: '#ffd9d2',
		selectedConflict: '#c8321f',
		thinLine: '#c4c7d0',
		thickLine: '#15171c',
		given: '#15171c',
		entered: '#4a51d8',
		onSelected: '#ffffff',
		error: '#c8321f'
	},
	dark: {
		board: '#22252d',
		peer: '#2f3350',
		sameDigit: '#454c86',
		selected: '#6a72f5',
		conflict: '#5c2b26',
		selectedConflict: '#d1442f',
		thinLine: '#3d414d',
		thickLine: '#9da1ad',
		given: '#f2f2ee',
		entered: '#a9b4ff',
		onSelected: '#ffffff',
		error: '#ffa192'
	}
} satisfies Record<Theme, Record<string, string>>;
