/**
 * Small settings kept between visits. Without storage (private mode) they last until reload.
 * Not for saved games: a phone that runs out of space may clear this. See "How it works" in README.
 */
const PREFIX = 'pixi-game-template:';

export function readSetting(key: string): string | null {
	try {
		return window.localStorage.getItem(PREFIX + key);
	} catch {
		return null;
	}
}

export function writeSetting(key: string, value: string): void {
	try {
		window.localStorage.setItem(PREFIX + key, value);
	} catch {
		/* storage unavailable */
	}
}
