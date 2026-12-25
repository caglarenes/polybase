<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { PAPER } from '#lib/engine/theme.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import { initAds } from '#lib/platform/ads.svelte.ts';
	import { onHardwareBack, setSystemBars } from '#lib/platform/native.ts';
	import { initPurchases } from '#lib/platform/purchases.svelte.ts';
	import { theme } from '#lib/state/theme.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		document.documentElement.setAttribute('data-theme', theme.current);
		void setSystemBars(theme.current);
	});
	$effect(() => {
		document.documentElement.lang = i18n.locale;
	});

	onMount(() => {
		// The store first: a player who has removed the ads should not get their consent form either.
		void initPurchases().then(initAds);

		// Android back button: game -> lobby, lobby -> background. No-op on web / iOS.
		let dispose = () => {};
		let unmounted = false;
		void onHardwareBack(() => {
			if (page.route.id === '/') return false;
			void goto(resolve('/'));
			return true;
		}).then((off) => (unmounted ? off() : (dispose = off)));

		return () => {
			unmounted = true;
			dispose();
		};
	});
</script>

<svelte:head>
	<meta name="theme-color" content={PAPER[theme.current]} />
</svelte:head>

{@render children()}
