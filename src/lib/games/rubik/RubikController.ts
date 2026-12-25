import {
	AmbientLight,
	Container3D,
	DirectionalLight,
	Mesh3D,
	PhongMaterial,
	PlaneGeometry,
	View3D
} from '@pixi/3d';
import { Container, type Application, type Ticker } from 'pixi.js';
import type { EventBus } from '#lib/engine/EventBus.ts';
import { PixiController } from '#lib/engine/PixiController.ts';
import { HandControls } from './HandControls.ts';
import { MotionBlur } from './MotionBlur.ts';
import { ShadowMaterial, type Box } from './shadowMaterial.ts';
import { BODY_COLORS, FACE_COLORS, SHADOW } from './colors.ts';
import { roundedCube, roundedPlate } from './cubeGeometry.ts';
import {
	CubeModel,
	axisAngleQuat,
	inverse,
	matToQuat,
	mulQuat,
	randomScramble,
	rotateVec,
	turnSpec,
	type Axis,
	type Quat,
	type Vec3
} from './cubeLogic.ts';
import type { Face, RubikEvents, RubikMove, RubikSnapshot } from './events.ts';

const CUBIE_RADIUS = 0.06;
const STICKER_SIZE = 0.82;
const STICKER_RADIUS = 0.12;
const STICKER_THICKNESS = 0.015;
/** Height of the shadow: just below the lowest corner, however the cube is held. */
const FLOOR = -2.65;
/** Wide enough for the shadow of the cube, however it is held. */
const FLOOR_SIZE = 11;
/**
 * How far the shadows of a turning layer and of the rest reach into each other. Without it their
 * soft edges would leave a light line between them.
 */
const SHADOW_OVERLAP = 0.4;
/** Bounding sphere of the whole cube, used to fit the camera. */
const CUBE_RADIUS = Math.sqrt(3) * 1.5;
/** The camera, the light and the shadow never move; the player turns the cube in front of them. */
const CAMERA_FOV = 40;
const CAMERA_DIRECTION: Vec3 = normalize([1, 0.85, 1.35]);
/** Towards the light: high up, a little to the viewer's left. */
const LIGHT: Vec3 = normalize([0, 1.9, 1]);
/** To the right on the screen: the axis on which the cube tips towards the viewer. */
const CAMERA_RIGHT: Vec3 = normalize([CAMERA_DIRECTION[2], 0, -CAMERA_DIRECTION[0]]);
/** A little below the cube's centre, which leaves room for the shadow. */
const CAMERA_TARGET: Vec3 = [0, -0.3, 0];
/** How far the camera looks down on the cube, in degrees. */
const CAMERA_ELEVATION = (Math.asin(CAMERA_DIRECTION[1]) * 180) / Math.PI;

type MoveSource = 'player' | 'scramble' | 'solve';

const DURATION_MS: Record<MoveSource, number> = { player: 190, scramble: 70, solve: 95 };
const MAX_PLAYER_QUEUE = 8;
/** Share of each frame's motion that is blurred, like a camera's shutter. 0 would be none. */
const SHUTTER = 0.6;

interface QueuedMove {
	move: RubikMove;
	source: MoveSource;
}

interface ActiveTurn extends QueuedMove {
	axis: Axis;
	direction: 1 | -1;
	indices: number[];
	startPos: Vec3[];
	startQuat: Quat[];
	elapsed: number;
	duration: number;
}

function normalize([x, y, z]: Vec3): Vec3 {
	const len = Math.hypot(x, y, z) || 1;
	return [x / len, y / len, z / len];
}

/** The part of the cube between two heights on one of its axes. */
function slab(axis: Axis, from: number, to: number, turn: Quat): Box {
	const box: Box = { centre: [0, 0, 0], half: [1.5, 1.5, 1.5], turn };
	box.centre[axis] = (from + to) / 2;
	box.half[axis] = Math.abs(to - from) / 2;
	return box;
}

const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * 3x3x3 Rubik's cube rendered with @pixi/3d inside a regular PixiJS v8 Application.
 * Logic lives in CubeModel (exact integer maths); this class only animates and draws it.
 */
export class RubikController extends PixiController {
	/** The cube rests until the player touches it. */
	protected override readonly drawOnDemand = true;
	readonly #bus: EventBus<RubikEvents>;
	readonly #model = new CubeModel();

	#scene: {
		view: View3D;
		blur: MotionBlur;
		hand: HandControls;
		cube: Container3D;
		cubies: Mesh3D[];
		body: PhongMaterial;
		shadow: ShadowMaterial;
	} | null = null;

	#queue: QueuedMove[] = [];
	#active: ActiveTurn | null = null;
	/** Every applied move since the cube was last solved, so "Solve" can play the inverse sequence. */
	#history: RubikMove[] = [];
	#playerMoves = 0;
	#scrambled = false;
	/** Camera distance at which the cube fits the playfield, before the player's zoom. */
	#distance = 1;
	readonly #lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

	constructor(bus: EventBus<RubikEvents>) {
		super();
		this.#bus = bus;

		this.track(bus.on('rubik:turn', (move) => this.#enqueuePlayerMove(move)));
		this.track(bus.on('rubik:scramble', () => this.scramble()));
		this.track(bus.on('rubik:solve', () => this.solve()));
		this.track(bus.on('rubik:reset', () => this.reset()));
	}

	protected onInit(app: Application): void {
		// The scene is drawn at the canvas' full native resolution (no dynamic downscaling).
		const view = new View3D({ resolution: 'inherit' });
		// The view gets a parent of its own, so the blur can draw it apart from the stage.
		const world = new Container({ children: [view] });
		const blur = new MotionBlur(app.renderer, world, view.camera);
		app.stage.addChild(world, blur.picture);

		// The look of the lobby cover: matt colours, close to flat. Ambient light gives every side 60%
		// of its colour, and the key light makes the upper side the brightest.
		const key = new DirectionalLight({ intensity: 0.46 * Math.PI, parent: view.root });
		key.position.set(...LIGHT);
		key.lookAt({ x: 0, y: 0, z: 0 });
		view.camera.fov = CAMERA_FOV;
		view.root.addChild(new AmbientLight({ intensity: 0.6 * Math.PI }));

		const matt = (baseColor: string) => new PhongMaterial({ baseColor, specularStrength: 0 });
		const cube = new Container3D({ label: 'cube', parent: view.root });
		const body = matt(BODY_COLORS[this.theme]);
		const cubieGeometry = roundedCube(1, CUBIE_RADIUS);
		// Stickers share one geometry and a material per colour, so they batch into instanced draws.
		const stickerGeometry = roundedPlate(STICKER_SIZE, STICKER_RADIUS, STICKER_THICKNESS);
		const stickerMaterials = Object.fromEntries(
			Object.entries(FACE_COLORS).map(([face, color]) => [face, matt(color)])
		) as Record<Face, PhongMaterial>;

		// The floor is invisible but for the shadow on it, and lies where the light throws the cube.
		const shadow = new ShadowMaterial(LIGHT, FLOOR);
		shadow.alpha = SHADOW[this.theme];
		const floor = new Mesh3D({
			geometry: new PlaneGeometry({ width: FLOOR_SIZE, height: FLOOR_SIZE }),
			material: shadow,
			position: { x: (LIGHT[0] / LIGHT[1]) * FLOOR, y: FLOOR, z: (LIGHT[2] / LIGHT[1]) * FLOOR },
			parent: view.root
		});
		floor.rotation.x = -Math.PI / 2;

		const cubies = this.#model.cubies.map((cubie) => {
			const mesh = new Mesh3D({ geometry: cubieGeometry, material: body, parent: cube });
			for (const { face, normal } of cubie.stickers) {
				const [x, y, z] = normal;
				const sticker = new Mesh3D({
					geometry: stickerGeometry,
					material: stickerMaterials[face],
					position: { x: x / 2, y: y / 2, z: z / 2 },
					parent: mesh
				});
				// The plate faces +Z: tip it over to the side it belongs to.
				if (y) sticker.rotation.x = (-y * Math.PI) / 2;
				else sticker.rotation.y = z < 0 ? Math.PI : (x * Math.PI) / 2;
			}
			return mesh;
		});

		const hand = new HandControls(app.canvas, {
			// From looking straight at the top to straight at the bottom.
			pitch: [-90 - CAMERA_ELEVATION, 90 - CAMERA_ELEVATION],
			zoom: [0.7, 2]
		});

		this.#scene = { view, blur, hand, cube, cubies, body, shadow };
		this.#syncAll();

		app.ticker.add(this.#tick);
	}

	protected override onDestroy(app: Application): void {
		app.ticker.remove(this.#tick);
		const scene = this.#scene;
		this.#scene = null;
		this.#queue = [];
		this.#active = null;
		if (!scene) return;
		scene.hand.destroy();
		scene.blur.destroy();
		scene.view.removeFromParent();
		// Everything in this view is ours: geometries, materials, textures, lights and the camera.
		scene.view.destroy(true);
	}

	protected override onTheme(): void {
		if (!this.#scene) return;
		this.#scene.body.baseColor = BODY_COLORS[this.theme];
		this.#scene.shadow.alpha = SHADOW[this.theme];
	}

	// ------------------------------------------------------------------ commands

	scramble(): void {
		if (this.#isBusy()) return;
		this.#queue = randomScramble(22).map((move) => ({ move, source: 'scramble' as const }));
		this.#emitState();
	}

	/** Plays the inverse of the whole history (scramble + player moves), animated. */
	solve(): void {
		if (this.#isBusy()) return;
		// A player turn that is still animating will be applied before the first solving move.
		const moves = this.#active ? [...this.#history, this.#active.move] : this.#history;
		if (moves.length === 0) return;
		this.#queue = [...moves]
			.reverse()
			.map((move) => ({ move: inverse(move), source: 'solve' as const }));
		this.#emitState();
	}

	/** Instant reset to the solved state. */
	reset(): void {
		this.#queue = [];
		this.#active = null;
		this.#history = [];
		this.#playerMoves = 0;
		this.#scrambled = false;
		this.#model.reset();
		this.#syncAll();
		this.#emitState();
	}

	#enqueuePlayerMove(move: RubikMove): void {
		if (this.#isBusy()) return;
		const pending = this.#queue.length + (this.#active ? 1 : 0);
		if (pending >= MAX_PLAYER_QUEUE) return;
		this.#queue.push({ move, source: 'player' });
		this.#emitState();
	}

	/** A scramble or solve is running, or waits for the player's last turn to finish. */
	#isBusy(): boolean {
		return [this.#active, this.#queue[0]].some((item) => item && item.source !== 'player');
	}

	// ------------------------------------------------------------------ animation

	#tick = (ticker: Ticker): void => {
		const scene = this.#scene;
		if (!scene) return;

		if (scene.hand.update(ticker.deltaMS)) this.#hold();

		if (!this.#active) this.#startNext();
		const turn = this.#active;
		if (!turn) {
			if (scene.blur.clear(ticker.elapsedMS)) this.redraw();
			return;
		}

		turn.elapsed += ticker.deltaMS;
		if (this.#lessMotion.matches || !scene.blur.affordable) {
			scene.blur.clear(ticker.elapsedMS);
			this.#pose(turn, turn.elapsed);
		} else {
			const open = ticker.deltaMS * SHUTTER;
			scene.blur.draw(ticker.elapsedMS, (t) => this.#pose(turn, turn.elapsed - open * (1 - t)));
		}
		if (turn.elapsed >= turn.duration) this.#finish(turn);
		this.redraw();
	};

	/** Turns the cube and moves the camera to where the player's hand wants them. */
	#hold(): void {
		if (!this.#scene) return;
		const { hand, cube, view, shadow } = this.#scene;
		const [x, y, z] = CAMERA_RIGHT;
		const s = Math.sin(hand.pitch / 2);
		const tip: Quat = [x * s, y * s, z * s, Math.cos(hand.pitch / 2)];
		const held = mulQuat(tip, axisAngleQuat(1, hand.yaw));
		cube.quaternion.set(...held);
		shadow.cast(slab(0, -1.5, 1.5, held));

		const [dx, dy, dz] = scale(CAMERA_DIRECTION, this.#distance * hand.zoom);
		const [tx, ty, tz] = CAMERA_TARGET;
		view.camera.position.set(tx + dx, ty + dy, tz + dz);
		view.camera.lookAt({ x: tx, y: ty, z: tz });
		const pixelsPerUnit =
			this.playfield.height /
			2 /
			(this.#distance * hand.zoom * Math.tan((CAMERA_FOV * Math.PI) / 360));
		hand.radius = 1.8 * pixelsPerUnit;
		this.redraw();
	}

	/** Places the turning layer as it is `elapsed` ms after the turn began. */
	#pose(turn: ActiveTurn, elapsed: number): void {
		const t = Math.min(1, Math.max(0, elapsed / turn.duration));
		const q = axisAngleQuat(turn.axis, turn.direction * (Math.PI / 2) * easeInOutCubic(t));
		turn.indices.forEach((cubieIndex, k) => {
			const mesh = this.#scene!.cubies[cubieIndex]!;
			mesh.position.set(...rotateVec(q, turn.startPos[k]!));
			mesh.quaternion.set(...mulQuat(q, turn.startQuat[k]!));
		});

		// The layer and the rest throw a shadow each.
		const { cube, shadow } = this.#scene!;
		const held: Quat = [cube.quaternion.x, cube.quaternion.y, cube.quaternion.z, cube.quaternion.w];
		const { axis, layer } = turnSpec(turn.move);
		shadow.cast(
			slab(axis, -1.5 * layer, (0.5 + SHADOW_OVERLAP) * layer, held),
			slab(axis, (0.5 - SHADOW_OVERLAP) * layer, 1.5 * layer, mulQuat(held, q))
		);
	}

	#startNext(): void {
		const next = this.#queue.shift();
		if (!next) return;
		const { axis, direction } = turnSpec(next.move);
		const indices = this.#model.layerOf(next.move);
		this.#active = {
			...next,
			axis,
			direction,
			indices,
			startPos: indices.map((i) => [...this.#model.cubies[i]!.pos]),
			startQuat: indices.map((i) => matToQuat(this.#model.cubies[i]!.rot)),
			elapsed: 0,
			duration: DURATION_MS[next.source]
		};
	}

	#finish(turn: ActiveTurn): void {
		this.#active = null;
		this.#model.apply(turn.move);
		// Snap the moved cubies to the exact integer state: no floating-point drift, ever.
		for (const i of turn.indices) this.#sync(i);
		this.#hold();

		if (turn.source !== 'solve') this.#history.push(turn.move);
		if (turn.source === 'player') this.#playerMoves++;

		const queueDone = this.#queue.length === 0;
		// Nothing left to undo, however the cube got solved.
		if (queueDone && this.#model.isSolved()) this.#history = [];
		if (turn.source === 'scramble' && queueDone) {
			this.#scrambled = true;
			this.#playerMoves = 0;
		}
		if (turn.source === 'solve' && queueDone) {
			this.#scrambled = false;
			this.#playerMoves = 0;
		}

		this.#bus.emit('rubik:turned', { ...turn.move, byPlayer: turn.source === 'player' });
		this.#emitState();
	}

	#sync(index: number): void {
		const mesh = this.#scene?.cubies[index];
		const cubie = this.#model.cubies[index];
		if (!mesh || !cubie) return;
		mesh.position.set(...cubie.pos);
		mesh.quaternion.set(...matToQuat(cubie.rot));
	}

	#syncAll(): void {
		for (let i = 0; i < this.#model.cubies.length; i++) this.#sync(i);
		this.#hold();
	}

	#emitState(): void {
		const solved = this.#model.isSolved();
		const snapshot: RubikSnapshot = {
			moves: this.#playerMoves,
			solved,
			scrambled: this.#scrambled,
			busy: this.#isBusy(),
			queued: this.#queue.filter((q) => q.source === 'player').length
		};
		this.#bus.emit('rubik:state', snapshot);
	}

	// ------------------------------------------------------------------ layout

	/** Camera distance at which the whole cube fits the view in both directions. */
	#fitDistance(): number {
		const vfov = (CAMERA_FOV * Math.PI) / 180;
		const aspect = this.playfield.width / Math.max(1, this.playfield.height);
		const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
		const fov = Math.min(vfov, hfov);
		return (CUBE_RADIUS / Math.sin(fov / 2)) * 1.15;
	}

	protected onLayout(): void {
		const scene = this.#scene;
		if (!scene) return;
		const { width: screenWidth, height: screenHeight, resolution } = this.viewport;
		scene.blur.resize(screenWidth, screenHeight, resolution);

		const { x, y, width, height } = this.playfield;
		// The 3D view only covers the free area between the HUD bars, so the cube is centred in it.
		// Snapped to physical pixels so the view's render target maps 1:1 onto the screen.
		const left = this.snap(x);
		const top = this.snap(y);
		scene.view.position.set(left, top);
		scene.view.setSize(
			Math.max(this.hairline, this.snap(x + width) - left),
			Math.max(this.hairline, this.snap(y + height) - top)
		);

		// Refits the cube to the new area (window resized, phone turned); the player's zoom stays.
		this.#distance = this.#fitDistance();
		this.#hold();
	}
}

function scale([x, y, z]: Vec3, s: number): Vec3 {
	return [x * s, y * s, z * s];
}
