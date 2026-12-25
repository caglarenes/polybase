import {
	Application,
	RendererType,
	Texture,
	UPDATE_PRIORITY,
	type ApplicationOptions,
	type ColorSource,
	type WebGLRenderer
} from 'pixi.js';
import { engineBus } from './EventBus.ts';
import { getRendererPreference } from './rendererPreference.ts';
import { getResolution } from './resolution.ts';
import { PAPER, type Theme } from './theme.ts';

/** Units Pixi 8.24's GlTextureSystem fills with Texture.EMPTY on context creation. */
const PIXI_PREBOUND_UNITS = 16;

/**
 * Workaround for Pixi 8.24 on GPUs that report more than 16 texture units
 * (e.g. Samsung Xclipse 940 = 32): the batch shader declares one sampler per unit, but Pixi
 * only binds an empty texture to units 0..15, so Chrome logs
 * "RENDER WARNING: there is no texture bound to the unit N" on every draw.
 * Binding Texture.EMPTY to the remaining batchable units, again after a context restore, fixes it.
 * See https://github.com/pixijs/pixijs/issues/12499
 */
function bindRemainingTextureUnits(renderer: WebGLRenderer): void {
	for (let unit = PIXI_PREBOUND_UNITS; unit < renderer.limits.maxBatchableTextures; unit++) {
		renderer.texture.bind(Texture.EMPTY, unit);
	}
}

/** A rectangle in CSS pixels, in the canvas' coordinate space (the canvas is `fixed inset-0`). */
export interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * Canvas size in CSS pixels plus the resolution to render at.
 * `width * resolution` and `height * resolution` are the exact physical pixel counts, so the
 * backing store maps 1:1 onto the screen (no resampling blur at fractional DPRs like 1.5 or 2.81).
 */
export interface Viewport {
	width: number;
	height: number;
	resolution: number;
}

let liveApplications = 0;

function reportLive(delta: number): void {
	liveApplications += delta;
	engineBus.emit('engine:instances', { live: liveApplications });
}

/**
 * Owns one Pixi `Application` and its lifecycle: `init` -> `resize`* -> `destroy`.
 *
 * Plain TypeScript, no Svelte imports: Pixi objects live here and never in reactive state.
 * Subclasses listen to commands in their constructor, because the buttons are on the screen before
 * the GPU is ready. They build their scene in `onInit`, lay it out in `onLayout` and free extras in
 * `onDestroy`.
 */
export abstract class PixiController {
	protected app: Application | null = null;
	/** Canvas size (CSS pixels) and render resolution (native devicePixelRatio, uncapped). */
	protected viewport: Viewport = { width: 1, height: 1, resolution: 1 };
	/** Free area between the HUD bars (already inside the safe area), in CSS pixels. */
	protected playfield: Rect = { x: 0, y: 0, width: 1, height: 1 };
	#measured = false;

	#initPromise: Promise<void> | null = null;
	#destroyed = false;
	readonly #disposers: Array<() => void> = [];

	protected theme: Theme = 'light';
	#paused = false;

	/**
	 * For games that stand still most of the time: a frame is drawn only after `redraw()`, which
	 * saves a lot of battery. Otherwise every frame is drawn.
	 */
	protected readonly drawOnDemand: boolean = false;
	#stale = true;

	/** Colour behind the scene: the same paper as the menus, unless a game overrides it. */
	protected get background(): ColorSource {
		return PAPER[this.theme];
	}

	get destroyed(): boolean {
		return this.#destroyed;
	}

	/** Creates the Application inside `host`. Safe to call once; later calls return the same promise. */
	init(host: HTMLElement): Promise<void> {
		this.#initPromise ??= this.#init(host);
		return this.#initPromise;
	}

	async #init(host: HTMLElement): Promise<void> {
		if (!this.#measured) {
			const box = host.getBoundingClientRect();
			this.viewport = {
				width: Math.max(1, box.width),
				height: Math.max(1, box.height),
				resolution: getResolution()
			};
		}

		const app = new Application();
		await app.init({
			width: this.viewport.width,
			height: this.viewport.height,
			resolution: this.viewport.resolution,
			autoDensity: true,
			antialias: true,
			background: this.background,
			powerPreference: 'high-performance',
			// 'webgpu' falls back to WebGL by itself when no WebGPU adapter is available
			preference: getRendererPreference(),
			...this.applicationOptions()
		});

		// The screen was left while the GPU context was being created.
		if (this.#destroyed) {
			app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true });
			return;
		}

		this.app = app;
		// resize() and setTheme() calls made while the GPU context was being created only stored their values.
		const { width, height, resolution } = this.viewport;
		app.renderer.resize(width, height, resolution);
		app.renderer.background.color = this.background;
		if (this.drawOnDemand) {
			app.ticker.remove(app.render, app);
			// Low priority, like Pixi's own: after everything that moves in this frame.
			app.ticker.add(this.#drawIfStale, this, UPDATE_PRIORITY.LOW);
		}
		document.addEventListener('visibilitychange', this.#runOrRest);
		this.track(() => document.removeEventListener('visibilitychange', this.#runOrRest));
		this.#runOrRest();
		if (app.renderer.type === RendererType.WEBGL) this.#watchContext(app.renderer as WebGLRenderer);
		app.canvas.style.display = 'block';
		host.appendChild(app.canvas);
		reportLive(+1);
		engineBus.emit('engine:renderer', {
			name: app.renderer.type === RendererType.WEBGPU ? 'webgpu' : 'webgl'
		});

		await this.onInit(app);
		if (this.#destroyed) return;
		this.onLayout();
		this.redraw();
	}

	/** Runs now and whenever the browser took the GPU context away and gave it back. */
	#watchContext(renderer: WebGLRenderer): void {
		const contextChange = () => {
			bindRemainingTextureUnits(renderer);
			this.redraw();
		};
		contextChange();
		// Comes after GlTextureSystem's own contextChange (systems are registered first).
		renderer.runners.contextChange.add({ contextChange });
	}

	/**
	 * Stops the ticker (rendering, animations, game clocks) while the page is hidden: a background
	 * tab, the app sent to the background, the screen turned off. Capacitor's Android bridge does
	 * not pause the WebView itself, and the browser fires the same event, so one listener covers
	 * web and native. `Ticker.start()` resets the frame clock, so hidden time never reaches `deltaMS`.
	 */
	#runOrRest = (): void => {
		if (!this.app) return;
		if (document.hidden || this.#paused) {
			this.app.ticker.stop();
			return;
		}
		this.redraw();
		this.app.ticker.start();
	};

	#drawIfStale(): void {
		if (!this.#stale || !this.app) return;
		this.#stale = false;
		this.app.render();
	}

	/** The picture has changed. Only needed with `drawOnDemand`. */
	protected redraw(): void {
		this.#stale = true;
	}

	/** Extra `Application.init` options for subclasses. */
	protected applicationOptions(): Partial<ApplicationOptions> {
		return {};
	}

	/**
	 * Called by the Svelte host whenever the window, the HUD or the device pixel ratio changes.
	 * Works before `init` too (values are kept for the first layout).
	 */
	resize(viewport: Viewport, playfield: Rect): void {
		const next: Viewport = {
			width: Math.max(1, viewport.width),
			height: Math.max(1, viewport.height),
			resolution: viewport.resolution > 0 ? viewport.resolution : getResolution()
		};
		const prev = this.viewport;
		const canvasChanged =
			next.width !== prev.width ||
			next.height !== prev.height ||
			next.resolution !== prev.resolution;

		this.viewport = next;
		this.playfield = playfield;
		this.#measured = true;
		if (!this.app || this.#destroyed) return;
		// Resizing clears the drawing buffer, so only do it when the canvas really changed.
		if (canvasChanged) this.app.renderer.resize(next.width, next.height, next.resolution);
		this.onLayout();
		this.redraw();
	}

	/** Called by the Svelte host while something native, such as a full-screen ad, covers the game. */
	setPaused(paused: boolean): void {
		this.#paused = paused;
		this.#runOrRest();
	}

	/** Called by the Svelte host at the start and whenever the player switches between light and dark. */
	setTheme(theme: Theme): void {
		if (theme === this.theme) return;
		this.theme = theme;
		if (!this.app || this.#destroyed) return;
		this.app.renderer.background.color = this.background;
		this.onTheme();
		this.redraw();
	}

	/** Snaps a CSS-pixel coordinate to the physical pixel grid (crisp edges, no half-pixel blur). */
	protected snap(value: number): number {
		const r = this.viewport.resolution;
		return Math.round(value * r) / r;
	}

	/** One physical pixel, in CSS pixels. */
	protected get hairline(): number {
		return 1 / this.viewport.resolution;
	}

	/** Registers cleanup (bus subscriptions, listeners) that runs on destroy. */
	protected track(dispose: () => void): void {
		this.#disposers.push(dispose);
	}

	destroy(): void {
		if (this.#destroyed) return;
		this.#destroyed = true;

		for (const dispose of this.#disposers.splice(0)) dispose();

		const app = this.app;
		if (!app) return; // init still pending: #init() tears the app down when it resolves
		this.app = null;

		this.onDestroy(app);
		// removeView: detach the <canvas>; children/texture/textureSource: free the scene and GPU textures.
		// Pixi's WebGL context system calls WEBGL_lose_context on destroy, so contexts don't pile up.
		app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true });
		reportLive(-1);
	}

	protected abstract onInit(app: Application): void | Promise<void>;
	protected abstract onLayout(): void;
	/** Recolour the scene for `this.theme`. The background has already changed. */
	protected onTheme(): void {}
	protected onDestroy(_app: Application): void {}
}
