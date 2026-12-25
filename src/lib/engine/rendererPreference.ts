/**
 * Which Pixi renderer to ask for. 'webgpu' falls back to WebGL automatically where the browser has
 * no WebGPU adapter (for example the Android System WebView on many devices).
 * Kept between visits; `?renderer=webgpu|webgl` in the URL overrides it for one load.
 * No Pixi import, so the lobby can use it without loading the engine.
 */
import { readSetting, writeSetting } from '#lib/storage.ts';

export type RendererPreference = 'webgl' | 'webgpu';

function parse(value: string | null | undefined): RendererPreference | null {
	return value === 'webgpu' || value === 'webgl' ? value : null;
}

export function getRendererPreference(): RendererPreference {
	if (typeof window === 'undefined') return 'webgl';
	const fromUrl = parse(new URL(window.location.href).searchParams.get('renderer'));
	return fromUrl ?? parse(readSetting('renderer')) ?? 'webgl';
}

export function setRendererPreference(preference: RendererPreference): void {
	writeSetting('renderer', preference);
}

/** Whether this browser can actually create a WebGPU adapter (navigator.gpu alone is not enough). */
export async function detectWebGpu(): Promise<boolean> {
	// Typed as always there, but missing in older WebViews and on plain http.
	const gpu: GPU | undefined = navigator.gpu;
	if (!gpu) return false;
	try {
		return (await gpu.requestAdapter()) !== null;
	} catch {
		return false;
	}
}
