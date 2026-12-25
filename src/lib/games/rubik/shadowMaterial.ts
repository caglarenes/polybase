import { FlatMaterial, type ShaderBit } from '@pixi/3d';
import { rotateVec, type Quat, type Vec3 } from './cubeLogic.ts';

/** A box in the scene: `half` is its size from the centre to each side, `turn` how it is held. */
export interface Box {
	centre: Vec3;
	half: Vec3;
	turn: Quat;
}

/** Size of the light. 0 gives a hard edge; more makes the shadow softer the higher its caster is. */
const SOFTNESS = 0.25;

/*
 * On a flat floor the shadow of a box is bounded by three pairs of parallel lines, one pair for each
 * direction its edges run in. So for every point of the floor it is enough to ask three times how
 * far it lies outside such a pair. No shadow map, and the edges can be as soft as wanted.
 *
 * `x`, `y`, `z` are the half sides of the box where the light throws them on the floor (xy), with
 * their rise (z). `centre` is the same for its middle, so `centre.z` is its height above the floor.
 */
const wgsl = /* wgsl */ `
	fn shadowBetween(p: vec2<f32>, height: f32, side: vec3<f32>, a: vec3<f32>, b: vec3<f32>) -> f32 {
		let across = vec2<f32>(-side.y, side.x) / max(length(side.xy), 0.0001);
		let reach = vec2<f32>(dot(a.xy, across), dot(b.xy, across));
		let d = dot(p, across);
		// How high the edge is that throws this side of the shadow: the higher, the softer.
		let rise = dot(clamp(reach * 5.0, vec2<f32>(-1.0), vec2<f32>(1.0)), vec2<f32>(a.z, b.z));
		let blur = max(${SOFTNESS} * (height + sign(d) * rise), 0.02);
		return 1.0 - smoothstep(-blur, blur, abs(d) - abs(reach.x) - abs(reach.y));
	}
	fn boxShadow(floor: vec2<f32>, centre: vec3<f32>, x: vec3<f32>, y: vec3<f32>, z: vec3<f32>) -> f32 {
		let p = floor - centre.xy;
		return shadowBetween(p, centre.z, x, y, z)
			* shadowBetween(p, centre.z, y, z, x)
			* shadowBetween(p, centre.z, z, x, y);
	}`;

/** The same in GLSL, for WebGL. */
const glsl = /* glsl */ `
	float shadowBetween(vec2 p, float height, vec3 side, vec3 a, vec3 b) {
		vec2 across = vec2(-side.y, side.x) / max(length(side.xy), 0.0001);
		vec2 reach = vec2(dot(a.xy, across), dot(b.xy, across));
		float d = dot(p, across);
		float rise = dot(clamp(reach * 5.0, -1.0, 1.0), vec2(a.z, b.z));
		float blur = max(${SOFTNESS} * (height + sign(d) * rise), 0.02);
		return 1.0 - smoothstep(-blur, blur, abs(d) - abs(reach.x) - abs(reach.y));
	}
	float boxShadow(vec2 ground, vec3 centre, vec3 x, vec3 y, vec3 z) {
		vec2 p = ground - centre.xy;
		return shadowBetween(p, centre.z, x, y, z)
			* shadowBetween(p, centre.z, y, z, x)
			* shadowBetween(p, centre.z, z, x, y);
	}`;

const FIELDS = ['Centre', 'X', 'Y', 'Z'] as const;
const boxFields = (box: string) => FIELDS.map((field) => box + field);
const boxCall = (box: string) =>
	boxFields(box)
		.map((field) => `material.${field}`)
		.join(', ');

const softShadowBit: ShaderBit = {
	name: 'softBoxShadow',
	bindings: {
		material: Object.fromEntries(
			[...boxFields('a'), ...boxFields('b')].map((f) => [f, 'vec3<f32>' as const])
		)
	},
	gpu: {
		header: wgsl,
		fragment: {
			material: `alpha *= max(
				boxShadow(input.vPosition.xz, ${boxCall('a')}),
				boxShadow(input.vPosition.xz, ${boxCall('b')})
			);`
		}
	},
	gl: {
		fragment: {
			header: glsl,
			material: `alpha *= max(
				boxShadow(vPosition.xz, ${boxCall('a')}),
				boxShadow(vPosition.xz, ${boxCall('b')})
			);`
		}
	}
};

/**
 * The soft shadow of two boxes on the floor, for a plane that lies there. Like the shadow of a
 * lamp, not of a point: sharper where the box is close to the floor, softer where it is high up.
 *
 * It has no need for the shadow maps of @pixi/3d, which WebGL in the iOS Simulator cannot read.
 */
export class ShadowMaterial extends FlatMaterial {
	readonly #light: Vec3;
	readonly #floor: number;

	/** `light` points towards the light, `floor` is the height of the plane. */
	constructor(light: Vec3, floor: number) {
		super({ baseColor: '#000000', alphaMode: 'blend', extraBits: [softShadowBit] });
		this.#light = light;
		this.#floor = floor;
	}

	/** What throws the shadow from now on. */
	cast(a: Box, b: Box = a): void {
		this.#set('a', a);
		this.#set('b', b);
	}

	#set(name: 'a' | 'b', { centre, half, turn }: Box): void {
		const [x, y, z] = rotateVec(turn, centre);
		this.data[`${name}Centre`] = this.#throw([x, y - this.#floor, z]);
		this.data[`${name}X`] = this.#throw(rotateVec(turn, [half[0], 0, 0]));
		this.data[`${name}Y`] = this.#throw(rotateVec(turn, [0, half[1], 0]));
		this.data[`${name}Z`] = this.#throw(rotateVec(turn, [0, 0, half[2]]));
	}

	/** Where the light throws a point `y` above the floor, followed by that height. */
	#throw([x, y, z]: Vec3): Vec3 {
		const [lx, ly, lz] = this.#light;
		return [x - (lx / ly) * y, z - (lz / ly) * y, y];
	}
}
