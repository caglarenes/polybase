<!-- Lobby: pure Svelte + Tailwind. No Pixi is loaded on this route. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/app.ts';
	import Button from '#lib/components/Button.svelte';
	import Segmented from '#lib/components/Segmented.svelte';
	import SettingRow from '#lib/components/SettingRow.svelte';
	import {
		detectWebGpu,
		getRendererPreference,
		setRendererPreference,
		type RendererPreference
	} from '#lib/engine/rendererPreference.ts';
	import { getResolution } from '#lib/engine/resolution.ts';
	import { games } from '#lib/games/index.ts';
	import { LOCALES, i18n } from '#lib/i18n.svelte.ts';
	import { t } from '#lib/messages.ts';
	import { platformName } from '#lib/platform/native.ts';
	import { buyRemoveAds, purchases, restorePurchases } from '#lib/platform/purchases.svelte.ts';
	import { engineHud } from '#lib/state/engine.svelte.ts';
	import { theme } from '#lib/state/theme.svelte.ts';

	const RENDERERS = { webgl: 'WebGL', webgpu: 'WebGPU' } as const;
	const PLATFORMS: Record<string, string> = { web: 'Web', ios: 'iOS', android: 'Android' };
	const platform = PLATFORMS[platformName()] ?? platformName();

	let rendererPreference = $state<RendererPreference>(getRendererPreference());
	let webGpuAvailable = $state<boolean | null>(null);
	$effect(() => {
		let cancelled = false;
		void detectWebGpu().then((ok) => {
			if (!cancelled) webGpuAvailable = ok;
		});
		return () => (cancelled = true);
	});

	function chooseRenderer(preference: RendererPreference) {
		rendererPreference = preference;
		setRendererPreference(preference);
	}

	const rendererNote = $derived(
		webGpuAvailable === false
			? t().rendererMissing
			: engineHud.renderer
				? t().rendererLast(RENDERERS[engineHud.renderer])
				: t().rendererChoice
	);

	/** The store is open, or a question to it is still unanswered. */
	let shopping = $state(false);
	let shopNote = $state('');

	async function removeAds() {
		shopping = true;
		shopNote = (await buyRemoveAds()) === 'failed' ? t().purchaseFailed : '';
		shopping = false;
	}

	async function restore() {
		shopping = true;
		shopNote = (await restorePurchases()) ? '' : t().restoreNothing;
		shopping = false;
	}

	const readScreen = () => ({
		dpr: getResolution(),
		width: window.innerWidth,
		height: window.innerHeight
	});
	let screen = $state(readScreen());
	const facts = $derived([
		{ label: t().platform, value: platform },
		{
			label: t().resolution,
			value: `${Math.round(screen.width * screen.dpr)} × ${Math.round(screen.height * screen.dpr)}`
		},
		{
			label: t().pixelRatio,
			value: screen.dpr.toLocaleString(i18n.locale, { maximumFractionDigits: 2 })
		},
		// Leaving a game must free its GPU context, so anything but 0 here is a leak.
		{ label: t().openScenes, value: String(engineHud.liveApps) }
	]);
</script>

<svelte:head>
	<title>{APP_NAME}</title>
</svelte:head>

<svelte:window onresize={() => (screen = readScreen())} />

<main class="h-full overflow-y-auto bg-paper p-safe text-ink">
	<div
		class="mx-auto flex min-h-full max-w-5xl flex-col px-5 pt-8 pb-6 sm:px-8 sm:pt-14 sideways:pt-8"
	>
		<header class="max-w-xl">
			<h1 class="font-display text-[2.5rem] leading-none font-semibold tracking-tight sm:text-6xl">
				{APP_NAME}
			</h1>
			<p class="mt-3 text-base text-ink-soft sm:mt-4 sm:text-lg">
				{t().intro}
			</p>
		</header>

		<nav class="mt-7 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5" aria-label={t().games}>
			{#each games as { path, title, description, color, cover: Cover } (path)}
				<a
					href={resolve(path)}
					style:background-color={color}
					class="group flex h-72 flex-col text-on-tile overflow-hidden rounded-2xl outline-offset-4 transition active:scale-[0.99] sm:h-[27rem] sideways:h-64"
				>
					<div class="px-5 pt-5 sm:px-7 sm:pt-6">
						<h2
							class="font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl"
						>
							{title()}
						</h2>
						<p class="mt-0.5 text-[0.9375rem] text-on-tile/75 sm:text-base">{description()}</p>
					</div>
					<div
						class="flex min-h-0 flex-1 justify-center transition duration-300 ease-out motion-safe:group-hover:-translate-y-1.5 [&>svg]:h-[118%] [&>svg]:max-w-none"
					>
						<Cover />
					</div>
				</a>
			{/each}
		</nav>

		<footer class="mt-auto pt-10">
			<div class="border-t-2 border-ink">
				<SettingRow label={t().appearance}>
					<Segmented
						options={{ auto: t().auto, light: t().light, dark: t().dark }}
						value={theme.choice}
						onchange={(choice) => (theme.choice = choice)}
					/>
				</SettingRow>
				<SettingRow label={t().language}>
					<Segmented
						options={LOCALES}
						value={i18n.locale}
						onchange={(locale) => (i18n.locale = locale)}
					/>
				</SettingRow>
				<!-- Only where a store has the product: never on the web. -->
				{#if purchases.adsRemoved}
					<SettingRow label={t().removeAds} note={t().removeAdsOwned} />
				{:else if purchases.price}
					<SettingRow label={t().removeAds} note={shopNote || t().removeAdsNote}>
						<div class="flex flex-wrap gap-2 [&>button]:px-5">
							<Button disabled={shopping} onclick={restore}>{t().restore}</Button>
							<Button kind="ink" disabled={shopping} onclick={removeAds}>
								{purchases.price}
							</Button>
						</div>
					</SettingRow>
				{/if}
				<SettingRow label={t().renderer} note={rendererNote}>
					<Segmented options={RENDERERS} value={rendererPreference} onchange={chooseRenderer} />
				</SettingRow>
			</div>
			<dl class="grid grid-cols-2 gap-x-6 pt-1 sm:grid-cols-4">
				{#each facts as { label, value } (label)}
					<div class="py-3">
						<dt class="text-sm text-ink-soft">{label}</dt>
						<dd class="font-semibold tabular-nums">{value}</dd>
					</div>
				{/each}
			</dl>
			{#if engineHud.lastError}
				<p class="border-t border-rule py-3 text-sm text-bad">
					{t().lastError(engineHud.lastError)}
				</p>
			{/if}
		</footer>
	</div>
</main>
