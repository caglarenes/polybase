/** The two shapes of the cube that @pixi/3d has no primitive for. Counter-clockwise faces look outwards. */
import { Geometry3D } from '@pixi/3d';

const SIDES = [
	{ normal: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
	{ normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
	{ normal: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
	{ normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
	{ normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
	{ normal: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] }
] as const;

/** A cube whose edges and corners are rounded with `radius`. `steps`: how finely. */
export function roundedCube(size: number, radius: number, steps = 4): Geometry3D {
	const half = size / 2;
	const inner = half - radius;
	// Grid lines of one side: close together over the two rounded edges, none on the flat part.
	const arc = Array.from(
		{ length: steps + 1 },
		(_, i) => Math.tan(((i / steps) * Math.PI) / 4) * radius
	);
	const lines = [...arc.map((a) => -inner - a).reverse(), ...arc.map((a) => inner + a)];
	const n = lines.length;

	const positions: number[] = [];
	const normals: number[] = [];
	const indices: number[] = [];
	for (const { normal, u, v } of SIDES) {
		const first = positions.length / 3;
		for (const a of lines) {
			for (const b of lines) {
				// A point on the sharp cube, pulled in to `radius` from the nearest point of the inner cube.
				const sharp = normal.map((k, i) => k * half + u[i]! * a + v[i]! * b);
				const core = sharp.map((p) => Math.min(inner, Math.max(-inner, p)));
				const out = sharp.map((p, i) => p - core[i]!);
				const length = Math.hypot(...out);
				positions.push(...core.map((c, i) => c + (out[i]! / length) * radius));
				normals.push(...out.map((o) => o / length));
			}
		}
		for (let i = 0; i < n - 1; i++) {
			for (let j = 0; j < n - 1; j++) {
				const at = first + i * n + j;
				indices.push(at, at + n, at + n + 1, at, at + n + 1, at + 1);
			}
		}
	}
	return build(positions, normals, indices);
}

/** A thin square with rounded corners, lying in the XY plane with its face towards +Z. */
export function roundedPlate(
	size: number,
	radius: number,
	thickness: number,
	steps = 6
): Geometry3D {
	const inner = size / 2 - radius;
	const outline = [
		[1, 1],
		[-1, 1],
		[-1, -1],
		[1, -1]
	].flatMap(([sx, sy], corner) =>
		Array.from({ length: steps + 1 }, (_, i) => {
			const angle = ((corner + i / steps) * Math.PI) / 2;
			const [nx, ny] = [Math.cos(angle), Math.sin(angle)];
			return { x: sx! * inner + nx * radius, y: sy! * inner + ny * radius, nx, ny };
		})
	);
	const count = outline.length;

	// The face: a fan around the centre.
	const positions = [0, 0, thickness];
	const normals = [0, 0, 1];
	const indices: number[] = [];
	outline.forEach(({ x, y }, i) => {
		positions.push(x, y, thickness);
		normals.push(0, 0, 1);
		indices.push(0, 1 + i, 1 + ((i + 1) % count));
	});
	// The rim.
	const rim = positions.length / 3;
	outline.forEach(({ x, y, nx, ny }, i) => {
		positions.push(x, y, thickness, x, y, 0);
		normals.push(nx, ny, 0, nx, ny, 0);
		const [a, b] = [rim + i * 2, rim + ((i + 1) % count) * 2];
		indices.push(a, a + 1, b + 1, a, b + 1, b);
	});
	return build(positions, normals, indices);
}

function build(positions: number[], normals: number[], indices: number[]): Geometry3D {
	return new Geometry3D({
		positions: new Float32Array(positions),
		normals: new Float32Array(normals),
		uvs: new Float32Array((positions.length / 3) * 2),
		indices: new Uint16Array(indices)
	});
}
