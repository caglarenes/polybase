import type { Game } from '../index.ts';
import RubikCover from './RubikCover.svelte';
import { t } from './messages.ts';

export const rubik: Game = {
	path: '/rubik',
	title: () => t().title,
	description: () => t().description,
	color: '#ffd24a',
	cover: RubikCover
};
