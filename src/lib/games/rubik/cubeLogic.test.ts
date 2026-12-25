import { describe, expect, it } from 'vite-plus/test';
import type { RubikMove } from './events.ts';
import {
	CubeModel,
	FACES,
	inverse,
	matToQuat,
	mulVec,
	randomScramble,
	rotateVec
} from './cubeLogic.ts';

/** "R U R' U'" */
const parse = (text: string): RubikMove[] =>
	text.split(' ').map((move) => ({ face: move[0] as RubikMove['face'], prime: move[1] === "'" }));

function turned(moves: RubikMove[]): CubeModel {
	const cube = new CubeModel();
	for (const move of moves) cube.apply(move);
	return cube;
}

describe('CubeModel', () => {
	it('starts solved, with 26 cubies and 54 stickers', () => {
		const cube = new CubeModel();
		expect(cube.isSolved()).toBe(true);
		expect(cube.cubies).toHaveLength(26);
		expect(cube.cubies.flatMap((cubie) => cubie.stickers)).toHaveLength(54);
	});

	it.each(FACES)('%s turns nine cubies and is back after four turns', (face) => {
		const move = { face, prime: false };
		expect(new CubeModel().layerOf(move)).toHaveLength(9);
		expect(turned([move]).isSolved()).toBe(false);
		expect(turned([move, move, move, move]).isSolved()).toBe(true);
	});

	it("solves itself after six times R U R' U'", () => {
		const six = Array.from({ length: 6 }, () => parse("R U R' U'")).flat();
		expect(turned(six.slice(0, -4)).isSolved()).toBe(false);
		expect(turned(six).isSolved()).toBe(true);
	});

	it('is solved by undoing a scramble', () => {
		const scramble = randomScramble(25);
		expect(turned([...scramble, ...scramble.toReversed().map(inverse)]).isSolved()).toBe(true);
	});

	it('keeps position and rotation of every cubie in step', () => {
		for (const { home, pos, rot } of turned(randomScramble(50)).cubies) {
			const byMatrix = mulVec(rot, home);
			const byQuaternion = rotateVec(matToQuat(rot), home);
			pos.forEach((value, i) => {
				expect(byMatrix[i]).toBeCloseTo(value);
				expect(byQuaternion[i]).toBeCloseTo(value);
			});
		}
	});
});

it('never scrambles the same face twice in a row', () => {
	const moves = randomScramble(200);
	expect(moves).toHaveLength(200);
	expect(moves.some((move, i) => move.face === moves[i - 1]?.face)).toBe(false);
});
