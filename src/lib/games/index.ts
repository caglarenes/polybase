/**
 * The games in the lobby, in order. A new game needs a folder next to this file, a route in
 * src/routes and its place in this list. Removing a game is the same steps backwards.
 * No Pixi import: controllers are only loaded by their own route.
 */
import type { Component } from 'svelte';
import type { PageRouteId } from '$app/types';
import { rubik } from './rubik/info.ts';
import { sudoku } from './sudoku/info.ts';

export interface Game {
	path: PageRouteId;
	/** Functions, because the texts follow the language. */
	title: () => string;
	description: () => string;
	/** The lobby tile and the main button in the game. Dark text must read well on it. */
	color: string;
	/** Drawing on the lobby tile. */
	cover: Component;
}

export const games: Game[] = [sudoku, rubik];
