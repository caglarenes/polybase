import type { EventBus } from '#lib/engine/EventBus.ts';
import type { RubikEvents, RubikSnapshot } from './events.ts';

const initial = (): RubikSnapshot => ({
	moves: 0,
	solved: true,
	scrambled: false,
	busy: false,
	queued: 0
});

/** What the cube's HUD shows: plain values copied from the bus, never Pixi objects. */
export const rubikHud = $state<RubikSnapshot>(initial());

/** Connects a Rubik bus to `rubikHud`. Returns the unsubscribe function. */
export function bindRubikHud(bus: EventBus<RubikEvents>): () => void {
	Object.assign(rubikHud, initial());
	return bus.on('rubik:state', (snapshot) => Object.assign(rubikHud, snapshot));
}
