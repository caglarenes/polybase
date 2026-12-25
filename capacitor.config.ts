import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'com.example.pixigame',
	appName: 'Pixi Game Template',
	// SvelteKit + adapter-static output (SPA fallback page: build/index.html)
	webDir: 'build',
	ios: {
		// We pad with env(safe-area-inset-*) ourselves (viewport-fit=cover), so the WebView must not inset.
		contentInset: 'never'
	},
	plugins: {
		// Capacitor 8+ core plugin (replaces @capacitor/status-bar edge-to-edge handling).
		// 'css' also injects --safe-area-inset-* variables on Android WebViews where env() is unreliable.
		SystemBars: {
			insetsHandling: 'css',
			initialViewportFitValueHint: 'cover',
			// Until the page has loaded and calls setSystemBars() (src/lib/platform/native.ts).
			style: 'DEFAULT'
		}
	}
};

export default config;
