/**
 * Turning something by hand: drag to turn it, two fingers or the wheel to zoom. It only keeps the
 * numbers; the game applies them. Yaw goes round the object's own upright axis, pitch tips it
 * towards the viewer.
 */
const DEGREE = Math.PI / 180;
/** How long it keeps turning after being let go. */
const MOMENTUM_MS = 140;
/** Radians per millisecond that nobody can see any more: a tenth of a degree per second. */
const STOPPED = 0.000002;
/** Pause between the last movement and letting go that counts as "stopped first". */
const STILL_MS = 60;

export class HandControls {
	yaw = 0;
	pitch = 0;
	/** Distance factor: smaller is nearer. */
	zoom = 1;
	/** Radius of the object on the screen in CSS pixels, so its surface follows the finger. */
	radius = 100;

	readonly #canvas: HTMLCanvasElement;
	readonly #limits: { pitch: [number, number]; zoom: [number, number] };
	readonly #listening = new AbortController();
	readonly #fingers = new Map<number, { x: number; y: number }>();
	/** Radians per millisecond. */
	#speed = { yaw: 0, pitch: 0 };
	#movedAt = 0;
	#changed = false;

	constructor(
		canvas: HTMLCanvasElement,
		limits: { pitch: [number, number]; zoom: [number, number] }
	) {
		this.#canvas = canvas;
		this.#limits = limits;
		const { signal } = this.#listening;
		canvas.addEventListener('pointerdown', this.#down, { signal });
		canvas.addEventListener('pointermove', this.#move, { signal });
		canvas.addEventListener('pointerup', this.#up, { signal });
		canvas.addEventListener('pointercancel', this.#up, { signal });
		// Not passive: a pinch on a trackpad would zoom the whole page.
		canvas.addEventListener('wheel', this.#wheel, { signal, passive: false });
	}

	/** Lets the momentum run. Call it every frame; true when anything has changed since the last. */
	update(deltaMs: number): boolean {
		const { yaw, pitch } = this.#speed;
		if (this.#fingers.size === 0 && Math.hypot(yaw, pitch) > STOPPED) {
			this.#turn(yaw * deltaMs, pitch * deltaMs);
			const fade = Math.exp(-deltaMs / MOMENTUM_MS);
			this.#speed = { yaw: yaw * fade, pitch: pitch * fade };
		}
		const changed = this.#changed;
		this.#changed = false;
		return changed;
	}

	destroy(): void {
		this.#listening.abort();
	}

	#turn(yaw: number, pitch: number): void {
		const [min, max] = this.#limits.pitch;
		this.yaw += yaw;
		this.pitch = Math.min(max * DEGREE, Math.max(min * DEGREE, this.pitch + pitch));
		this.#changed = true;
	}

	#zoomBy(factor: number): void {
		const [min, max] = this.#limits.zoom;
		this.zoom = Math.min(max, Math.max(min, this.zoom * factor));
		this.#changed = true;
	}

	/** Distance between the first two fingers. */
	#spread(): number {
		const [a, b] = [...this.#fingers.values()];
		return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
	}

	#down = (e: PointerEvent): void => {
		if (e.button !== 0) return;
		this.#canvas.setPointerCapture(e.pointerId);
		this.#fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		this.#speed = { yaw: 0, pitch: 0 };
		this.#movedAt = e.timeStamp;
	};

	#move = (e: PointerEvent): void => {
		const finger = this.#fingers.get(e.pointerId);
		if (!finger) return;
		const [dx, dy] = [e.clientX - finger.x, e.clientY - finger.y];
		const before = this.#spread();
		finger.x = e.clientX;
		finger.y = e.clientY;

		if (this.#fingers.size > 1) {
			const after = this.#spread();
			if (before > 0 && after > 0) this.#zoomBy(before / after);
			return;
		}
		const [yaw, pitch] = [dx / this.radius, dy / this.radius];
		this.#turn(yaw, pitch);
		// Averaged a little, because single events are uneven.
		const ms = Math.max(1, e.timeStamp - this.#movedAt);
		this.#speed.yaw += (yaw / ms - this.#speed.yaw) * 0.5;
		this.#speed.pitch += (pitch / ms - this.#speed.pitch) * 0.5;
		this.#movedAt = e.timeStamp;
	};

	#up = (e: PointerEvent): void => {
		if (!this.#fingers.delete(e.pointerId)) return;
		// Held still before letting go, or the end of a pinch: it stays where it is.
		if (this.#fingers.size > 0 || e.timeStamp - this.#movedAt > STILL_MS) {
			this.#speed = { yaw: 0, pitch: 0 };
		}
	};

	#wheel = (e: WheelEvent): void => {
		e.preventDefault();
		// A trackpad pinch arrives as small wheel steps with ctrlKey.
		this.#zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
	};
}
