<!-- Lobby cover: a scrambled cube with its top layer mid-turn, drawn from the real cube model. -->
<script lang="ts">
	import { createProjection, type Point3 } from '../projection.ts';
	import { FACE_COLORS } from './colors.ts';
	import { CubeModel, axisAngleQuat, mulVec, rotateVec, type Vec3 } from './cubeLogic.ts';
	import type { Face } from './events.ts';

	const SCRAMBLE: Face[] = ['R', 'F', 'D', 'L', 'B', 'R', 'U', 'F'];
	const NORMALS: Vec3[] = [
		[1, 0, 0],
		[-1, 0, 0],
		[0, 1, 0],
		[0, -1, 0],
		[0, 0, 1],
		[0, 0, -1]
	];

	const model = new CubeModel();
	for (const face of SCRAMBLE) model.apply({ face, prime: false });

	const project = createProjection(34, 31);
	const twist = axisAngleQuat(1, (-27 * Math.PI) / 180);
	const still = axisAngleQuat(1, 0);

	/** The four corners of a square of half-size `half`, `out` away from the cubie's centre. */
	function square(pos: Vec3, normal: Vec3, half: number, out: number): Vec3[] {
		const u: Vec3 = normal[0] !== 0 ? [0, 1, 0] : [1, 0, 0];
		const v: Vec3 = normal[2] !== 0 ? [0, 1, 0] : [0, 0, 1];
		return [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		].map(([a, b]) =>
			pos.map((p, i) => p + normal[i]! * out + (u[i]! * a! + v[i]! * b!) * half)
		) as Vec3[];
	}

	const path = (points: Point3[]) =>
		points
			.map(project)
			.map(({ x, y }) => `${(x * 100).toFixed(1)},${(y * 100).toFixed(1)}`)
			.join(' ');

	const cubies = model.cubies
		.map((cubie) => {
			const q = cubie.pos[1] === 1 ? twist : still;
			const faces = NORMALS.flatMap((normal) => {
				const facing = project(rotateVec(q, normal));
				if (facing.depth <= 0.02) return [];
				const turned = (half: number, out: number) =>
					path(square(cubie.pos, normal, half, out).map((corner) => rotateVec(q, corner)));
				const sticker = cubie.stickers.find((s) =>
					mulVec(cubie.rot, s.normal).every((n, i) => n === normal[i])
				);
				// Light from above: the lower a face looks, the more shade it gets.
				const up = rotateVec(q, normal)[1];
				return {
					body: turned(0.5, 0.5),
					sticker: sticker && { points: turned(0.36, 0.5), color: FACE_COLORS[sticker.face] },
					shade: up > 0.5 ? 0 : facing.x < 0 ? 0.04 : 0.2
				};
			});
			return { layer: cubie.pos[1], depth: project(rotateVec(q, cubie.pos)).depth, faces };
		})
		.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
</script>

<svg viewBox="-250 -272 500 610" aria-hidden="true">
	<ellipse cx="8" cy="188" rx="236" ry="66" fill="#15171c" opacity="0.13" />
	{#each cubies as cubie, i (i)}
		{#each cubie.faces as face, k (k)}
			<polygon
				points={face.body}
				fill="#15171c"
				stroke="#15171c"
				stroke-width="4"
				stroke-linejoin="round"
			/>
			{#if face.sticker}
				<polygon
					points={face.sticker.points}
					fill={face.sticker.color}
					stroke={face.sticker.color}
					stroke-width="11"
					stroke-linejoin="round"
				/>
				<polygon
					points={face.sticker.points}
					fill="#15171c"
					stroke="#15171c"
					stroke-width="11"
					stroke-linejoin="round"
					opacity={face.shade}
				/>
			{/if}
		{/each}
	{/each}
</svg>
