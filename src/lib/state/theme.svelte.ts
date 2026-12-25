/** Light and dark. The layout puts `theme.current` on <html>, GameStage hands it to the game. */
import type { Theme } from '#lib/engine/theme.ts';
import { readSetting, writeSetting } from '#lib/storage.ts';

export type ThemeChoice = 'auto' | Theme;

const saved = readSetting('theme');
let choice = $state<ThemeChoice>(saved === 'light' || saved === 'dark' ? saved : 'auto');

const darkDevice = window.matchMedia('(prefers-color-scheme: dark)');
let deviceTheme = $state<Theme>(darkDevice.matches ? 'dark' : 'light');
darkDevice.addEventListener('change', ({ matches }) => (deviceTheme = matches ? 'dark' : 'light'));

export const theme = {
	/** What the player picked. */
	get choice(): ThemeChoice {
		return choice;
	},
	set choice(next: ThemeChoice) {
		choice = next;
		writeSetting('theme', next);
	},
	/** What is on the screen. */
	get current(): Theme {
		return choice === 'auto' ? deviceTheme : choice;
	}
};
