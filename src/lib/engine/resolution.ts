/**
 * Native device pixel ratio, uncapped: the canvas renders 1:1 with physical pixels
 * (2.81 on a Galaxy S25 FE, 3 on many iPhones). The games are light enough for full resolution.
 * No Pixi import, so the lobby can show it without loading the engine.
 */
export function getResolution(): number {
	return typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
}
