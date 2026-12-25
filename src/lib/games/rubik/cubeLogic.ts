/**
 * Pure 3x3x3 cube model with exact integer maths (no float drift, no rendering).
 *
 * Every cubie keeps an integer position in {-1, 0, 1}^3 and an integer 3x3 rotation matrix.
 * A face turn multiplies both by the same quarter-turn matrix, so `pos = rot * home` always holds.
 * Axes: x = R(+)/L(-), y = U(+)/D(-), z = F(+)/B(-). Right-handed, same as @pixi/3d.
 */
import type { Face, RubikMove } from './events.ts';

export type Vec3 = [number, number, number];
/** Row-major 3x3 matrix. */
export type Mat3 = [number, number, number, number, number, number, number, number, number];
/** x, y, z, w */
export type Quat = [number, number, number, number];
export type Axis = 0 | 1 | 2;

export const FACES: readonly Face[] = ['U', 'D', 'L', 'R', 'F', 'B'];

const FACE_AXIS: Record<Face, { axis: Axis; sign: 1 | -1 }> = {
	R: { axis: 0, sign: 1 },
	L: { axis: 0, sign: -1 },
	U: { axis: 1, sign: 1 },
	D: { axis: 1, sign: -1 },
	F: { axis: 2, sign: 1 },
	B: { axis: 2, sign: -1 }
};

export const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export interface Sticker {
	/** Outward normal in the cubie's own (home) frame. */
	normal: Vec3;
	face: Face;
}

export interface Cubie {
	home: Vec3;
	pos: Vec3;
	rot: Mat3;
	stickers: Sticker[];
}

export interface TurnSpec {
	axis: Axis;
	/** Layer coordinate along `axis` (+1 or -1). */
	layer: 1 | -1;
	/** Turn direction as a right-handed rotation about the +axis: +1 = +90deg, -1 = -90deg. */
	direction: 1 | -1;
}

/** A clockwise face turn is -90deg about the face's outward normal. */
export function turnSpec({ face, prime }: RubikMove): TurnSpec {
	const { axis, sign } = FACE_AXIS[face];
	const direction = (-sign * (prime ? -1 : 1)) as 1 | -1;
	return { axis, layer: sign, direction };
}

export function inverse(move: RubikMove): RubikMove {
	return { face: move.face, prime: !move.prime };
}

/** Exact quarter-turn matrix about +axis, `direction` * 90deg. */
export function quarterTurn(axis: Axis, direction: 1 | -1): Mat3 {
	const s = direction;
	switch (axis) {
		case 0:
			return [1, 0, 0, 0, 0, -s, 0, s, 0];
		case 1:
			return [0, 0, s, 0, 1, 0, -s, 0, 0];
		case 2:
			return [0, -s, 0, s, 0, 0, 0, 0, 1];
	}
}

export function mulMat(a: Mat3, b: Mat3): Mat3 {
	const out: Mat3 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
	for (let r = 0; r < 3; r++) {
		for (let c = 0; c < 3; c++) {
			let sum = 0;
			for (let k = 0; k < 3; k++) sum += a[r * 3 + k]! * b[k * 3 + c]!;
			out[r * 3 + c] = sum;
		}
	}
	return out;
}

export function mulVec(m: Mat3, [x, y, z]: Vec3): Vec3 {
	return [
		m[0] * x + m[1] * y + m[2] * z,
		m[3] * x + m[4] * y + m[5] * z,
		m[6] * x + m[7] * y + m[8] * z
	];
}

/** Rotation matrix -> unit quaternion (Shepperd's method). */
export function matToQuat(m: Mat3): Quat {
	const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = m;
	const trace = m00 + m11 + m22;
	let q: Quat;
	if (trace > 0) {
		const s = Math.sqrt(trace + 1) * 2;
		q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4];
	} else if (m00 > m11 && m00 > m22) {
		const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
		q = [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
	} else if (m11 > m22) {
		const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
		q = [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s];
	} else {
		const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
		q = [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
	}
	return q;
}

export function axisAngleQuat(axis: Axis, angle: number): Quat {
	const half = angle / 2;
	const s = Math.sin(half);
	const q: Quat = [0, 0, 0, Math.cos(half)];
	q[axis] = s;
	return q;
}

/** a * b (b is applied first). */
export function mulQuat(a: Quat, b: Quat): Quat {
	const [ax, ay, az, aw] = a;
	const [bx, by, bz, bw] = b;
	return [
		aw * bx + ax * bw + ay * bz - az * by,
		aw * by - ax * bz + ay * bw + az * bx,
		aw * bz + ax * by - ay * bx + az * bw,
		aw * bw - ax * bx - ay * by - az * bz
	];
}

export function rotateVec(q: Quat, v: Vec3): Vec3 {
	// v' = q * v * q^-1, expanded
	const [qx, qy, qz, qw] = q;
	const [vx, vy, vz] = v;
	const tx = 2 * (qy * vz - qz * vy);
	const ty = 2 * (qz * vx - qx * vz);
	const tz = 2 * (qx * vy - qy * vx);
	return [
		vx + qw * tx + (qy * tz - qz * ty),
		vy + qw * ty + (qz * tx - qx * tz),
		vz + qw * tz + (qx * ty - qy * tx)
	];
}

function sameVec(a: Vec3, b: Vec3): boolean {
	return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function stickersFor(home: Vec3): Sticker[] {
	const stickers: Sticker[] = [];
	const [x, y, z] = home;
	if (x === 1) stickers.push({ normal: [1, 0, 0], face: 'R' });
	if (x === -1) stickers.push({ normal: [-1, 0, 0], face: 'L' });
	if (y === 1) stickers.push({ normal: [0, 1, 0], face: 'U' });
	if (y === -1) stickers.push({ normal: [0, -1, 0], face: 'D' });
	if (z === 1) stickers.push({ normal: [0, 0, 1], face: 'F' });
	if (z === -1) stickers.push({ normal: [0, 0, -1], face: 'B' });
	return stickers;
}

export class CubeModel {
	/** The 26 visible cubies (the hidden core is skipped). */
	readonly cubies: Cubie[] = [];

	constructor() {
		for (let x = -1; x <= 1; x++) {
			for (let y = -1; y <= 1; y++) {
				for (let z = -1; z <= 1; z++) {
					if (x === 0 && y === 0 && z === 0) continue;
					const home: Vec3 = [x, y, z];
					this.cubies.push({
						home,
						pos: [x, y, z],
						rot: [...IDENTITY],
						stickers: stickersFor(home)
					});
				}
			}
		}
	}

	reset(): void {
		for (const c of this.cubies) {
			c.pos = [...c.home];
			c.rot = [...IDENTITY];
		}
	}

	/** Indices of the cubies in the layer a move turns. */
	layerOf(move: RubikMove): number[] {
		const { axis, layer } = turnSpec(move);
		const out: number[] = [];
		this.cubies.forEach((c, i) => {
			if (c.pos[axis] === layer) out.push(i);
		});
		return out;
	}

	apply(move: RubikMove): void {
		const { axis, direction } = turnSpec(move);
		const q = quarterTurn(axis, direction);
		for (const i of this.layerOf(move)) {
			const c = this.cubies[i]!;
			c.pos = mulVec(q, c.pos);
			c.rot = mulMat(q, c.rot);
		}
	}

	/** Solved when every sticker still faces its own side (centres may spin in place). */
	isSolved(): boolean {
		return this.cubies.every((c) =>
			c.stickers.every((s) => sameVec(mulVec(c.rot, s.normal), s.normal))
		);
	}
}

/** Random scramble without immediately repeating (or undoing) the same face. */
export function randomScramble(length = 20, random: () => number = Math.random): RubikMove[] {
	const moves: RubikMove[] = [];
	let last: Face | null = null;
	while (moves.length < length) {
		const face = FACES[Math.floor(random() * FACES.length)]!;
		if (face === last) continue;
		moves.push({ face, prime: random() < 0.5 });
		last = face;
	}
	return moves;
}
