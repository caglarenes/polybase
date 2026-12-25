/**
 * Typed event bus: the only channel between the Svelte HUD (DOM) and the Pixi engines (canvas).
 *
 * - HUD -> engine: commands (`sudoku:input`, `rubik:turn`, ...)
 * - engine -> HUD: plain, serialisable snapshots (`sudoku:state`, `rubik:state`, ...)
 *
 * Each game declares its own events in src/lib/games/<game>/events.ts.
 * Payloads are plain data only. Pixi objects never travel over the bus and never reach Svelte state.
 */

type Listener<P> = (payload: P) => void;

/** `void` events are emitted without an argument: `bus.emit('sudoku:erase')`. */
type EmitArgs<P> = [P] extends [void] ? [] : [payload: P];

export class EventBus<Events extends object> {
	readonly #listeners = new Map<keyof Events, Set<Listener<never>>>();

	/** Subscribes and returns the matching unsubscribe function. */
	on<K extends keyof Events>(type: K, listener: Listener<Events[K]>): () => void {
		let set = this.#listeners.get(type);
		if (!set) {
			set = new Set();
			this.#listeners.set(type, set);
		}
		set.add(listener as Listener<never>);
		return () => this.off(type, listener);
	}

	off<K extends keyof Events>(type: K, listener: Listener<Events[K]>): void {
		const set = this.#listeners.get(type);
		if (!set) return;
		set.delete(listener as Listener<never>);
		if (set.size === 0) this.#listeners.delete(type);
	}

	emit<K extends keyof Events>(type: K, ...args: EmitArgs<Events[K]>): void {
		const set = this.#listeners.get(type);
		if (!set) return;
		const payload = args[0] as Events[K];
		// Snapshot: listeners added or removed during this emit don't change who gets this event.
		for (const listener of Array.from(set)) (listener as Listener<Events[K]>)(payload);
	}

	clear(): void {
		this.#listeners.clear();
	}
}

/** What the engine reports about itself, whichever game runs. */
export interface EngineEvents {
	/** Number of live Pixi `Application`s. Must drop back to 0 in the lobby. */
	'engine:instances': { live: number };
	/** The renderer Pixi actually created (a 'webgpu' preference can fall back to 'webgl'). */
	'engine:renderer': { name: 'webgl' | 'webgpu' };
}

/** Lives as long as the app. Game buses are created per screen and cleared on leave. */
export const engineBus = new EventBus<EngineEvents>();
