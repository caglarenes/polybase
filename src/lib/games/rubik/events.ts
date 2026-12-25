export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B';

export interface RubikMove {
	face: Face;
	/** Counter-clockwise (as seen looking at the face). */
	prime: boolean;
}

export interface RubikSnapshot {
	/** Moves made by the player since the last scramble / reset. */
	moves: number;
	solved: boolean;
	/** Started from a scramble (stays true until the next reset / auto-solve). */
	scrambled: boolean;
	/** A scramble or auto-solve is waiting or running; face buttons are locked. */
	busy: boolean;
	/** Queued (not yet animated) player moves. */
	queued: number;
}

export interface RubikEvents {
	// HUD -> engine
	'rubik:turn': RubikMove;
	'rubik:scramble': void;
	/** Animated solve: plays the inverse of the recorded move history. */
	'rubik:solve': void;
	/** Instant reset to the solved cube. */
	'rubik:reset': void;
	// engine -> HUD
	'rubik:state': RubikSnapshot;
	'rubik:turned': RubikMove & { byPlayer: boolean };
}
