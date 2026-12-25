import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite-plus';

// SvelteKit 3: there is no svelte.config.js any more (the build fails if one exists).
// All SvelteKit + vite-plugin-svelte options are passed to the `sveltekit()` plugin here.
export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode ($state / $derived / $effect) for app code, not for libraries.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// SPA mode: ssr/prerender are disabled in src/routes/+layout.ts,
			// every route is served by the fallback page (also what Capacitor loads).
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: 'index.html',
				precompress: false,
				strict: true
			})
		})
	],
	server: {
		host: true
	},
	build: {
		target: 'es2022'
	},
	lint: {
		ignorePatterns: ['build/**', '.svelte-kit/**', 'android/**', 'ios/**']
	}
});
