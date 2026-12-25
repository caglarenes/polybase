/**
 * Parallel projection for the lobby covers: 3D points (x right, y up, z towards the viewer) to
 * SVG coordinates. No Pixi import, so the lobby stays light.
 */
export type Point3 = readonly [x: number, y: number, z: number];

export interface Projected {
	x: number;
	y: number;
	/** Larger is nearer to the viewer: draw in ascending order. */
	depth: number;
}

/** `azimuth` turns the viewer around the object, `elevation` lifts them above it (degrees). */
export function createProjection(azimuth: number, elevation: number): (p: Point3) => Projected {
	const a = (azimuth * Math.PI) / 180;
	const e = (elevation * Math.PI) / 180;
	const [sinA, cosA, sinE, cosE] = [Math.sin(a), Math.cos(a), Math.sin(e), Math.cos(e)];
	return ([x, y, z]) => ({
		x: x * cosA - z * sinA,
		y: (x * sinA + z * cosA) * sinE - y * cosE,
		depth: (x * sinA + z * cosA) * cosE + y * sinE
	});
}
