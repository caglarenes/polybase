/**
 * What the engine reports about itself, for the lobby: primitive values only, never Pixi objects.
 * Each game keeps its own state next to its code (src/lib/games/<game>/hud.svelte.ts).
 */
import { engineBus } from '#lib/engine/EventBus.ts';

export const engineHud = $state({
	/** Live Pixi Applications. Should be 0 in the lobby (leak check). */
	liveApps: 0,
	lastError: '',
	/** Renderer the last game actually ran on ('' until a game has started). */
	renderer: '' as '' | 'webgl' | 'webgpu'
});

// GameStage imports this file, so it listens before any game starts. Never unsubscribed: the bus and
// this state both live as long as the page.
engineBus.on('engine:instances', ({ live }) => (engineHud.liveApps = live));
engineBus.on('engine:renderer', ({ name }) => (engineHud.renderer = name));
