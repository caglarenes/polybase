import type { Theme } from '#lib/engine/theme.ts';
import type { Face } from './events.ts';

/** Sticker colours, shared by the 3D cube, the face buttons and the lobby cover. */
export const FACE_COLORS: Record<Face, string> = {
	U: '#fbfbf8',
	D: '#ffd21f',
	F: '#1f9d55',
	B: '#2f62e8',
	R: '#e0332c',
	L: '#ff7a1a'
};

/** The plastic between the stickers: ink, or graphite where ink would vanish into the background. */
export const BODY_COLORS: Record<Theme, string> = { light: '#15171c', dark: '#3a3f4b' };

/** How dark the cube's shadow is at its darkest. A dark background needs more to show it. */
export const SHADOW: Record<Theme, number> = { light: 0.17, dark: 0.45 };
