import type { Camera3D } from '@pixi/3d';
import { Container, RenderTexture, Sprite, type Renderer } from 'pixi.js';

/**
 * One in-between position each, and where in the pixel it is drawn. More are smoother and slower.
 * No two share a row or a column, so their average has smooth edges without any multisampling.
 */
const SAMPLES = [
	[-0.4, -0.4],
	[-0.2, 0],
	[0, 0.4],
	[0.2, -0.2],
	[0.4, 0.2]
] as const;

/**
 * Motion blur for things that move inside a scene: draws the in-between positions of one frame and
 * shows their average. (`MotionBlurEffect` in @pixi/3d follows the camera only.)
 *
 * Nothing but `picture` is on the screen while a frame is blurred, and the cost of the extra
 * drawing is only paid then.
 */
export class MotionBlur {
	/** Add it to the stage, over the scene. */
	readonly picture: Sprite;
	/** Turns false for good on a device that drops frames because of the blur. */
	affordable = true;

	readonly #renderer: Renderer;
	readonly #scene: Container;
	readonly #camera: Camera3D;
	/** One in-between position, and the average so far. */
	readonly #sample: RenderTexture;
	readonly #average: RenderTexture;
	readonly #layer: Sprite;
	/** Average time between frames in ms, without and with the blur. */
	#stillMs = 16;
	#blurredMs = 16;

	constructor(renderer: Renderer, scene: Container, camera: Camera3D) {
		this.#renderer = renderer;
		this.#scene = scene;
		this.#camera = camera;
		const { width, height } = renderer.screen;
		const size = { width, height, resolution: renderer.resolution, dynamic: true };
		// Not multisampled like the canvas: on a phone that took 130 MB more, and longer to draw.
		this.#sample = RenderTexture.create(size);
		this.#average = RenderTexture.create(size);
		this.#layer = new Sprite(this.#sample);
		this.picture = new Sprite({ texture: this.#average, visible: false, eventMode: 'none' });
	}

	resize(width: number, height: number, resolution: number): void {
		this.#sample.resize(width, height, resolution);
		this.#average.resize(width, height, resolution);
	}

	/** `pose(0)` puts the scene where the last frame left it, `pose(1)` where this one ends. */
	draw(frameMs: number, pose: (t: number) => void): void {
		this.#blurredMs = average(this.#blurredMs, frameMs);
		if (this.#blurredMs > Math.max(20, this.#stillMs * 1.5)) this.affordable = false;
		this.#scene.visible = true;
		// On the canvas' own background, so soft shadows blend exactly as they do on the screen.
		const clearColor = this.#renderer.background.colorRgba;
		for (const [index, [x, y]] of SAMPLES.entries()) {
			const i = index + 1;
			pose(i / SAMPLES.length);
			this.#camera.jitter.set(x, y);
			this.#renderer.render({ container: this.#scene, target: this.#sample, clearColor });
			// The i-th layer at 1/i opacity makes every layer count the same.
			this.#layer.alpha = 1 / i;
			this.#renderer.render({
				container: this.#layer,
				target: this.#average,
				clear: i === 1,
				clearColor
			});
		}
		this.#camera.jitter.set(0, 0);
		this.#scene.visible = false;
		this.picture.visible = true;
	}

	/** Back to the scene itself. True when the screen still shows the blurred picture. */
	clear(frameMs: number): boolean {
		this.#stillMs = average(this.#stillMs, frameMs);
		const blurred = this.picture.visible;
		this.#scene.visible = true;
		this.picture.visible = false;
		return blurred;
	}

	destroy(): void {
		this.picture.destroy();
		this.#layer.destroy();
		// Frees the GPU memory. Not `destroy(true)`: on WebGPU Pixi 8.24 never lets go of a texture it
		// has drawn in a batch, and warns when one is destroyed.
		this.#sample.source.unload();
		this.#average.source.unload();
	}
}

/** Moving average over about ten frames. The cap keeps a single hiccup from deciding. */
function average(before: number, frameMs: number): number {
	return before + (Math.min(frameMs, 50) - before) * 0.1;
}
