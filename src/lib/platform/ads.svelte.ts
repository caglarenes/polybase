/**
 * Full-screen AdMob ads (Android and iOS only; on the web every call is a no-op).
 * The plugin is loaded lazily.
 */
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { purchases } from './purchases.svelte.ts';

type AdMobModule = typeof import('@capacitor-community/admob');
type AdKind = 'rewarded' | 'interstitial';

/** Google's demo publisher: always serves test ads, safe to tap. */
const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';

/**
 * Ad units per platform. Replace them together with the app IDs in
 * ios/App/App/Info.plist and android/app/src/main/res/values/strings.xml.
 */
const AD_UNITS: Record<'ios' | 'android', Record<AdKind, string>> = {
	ios: {
		rewarded: `${TEST_PUBLISHER}/1712485313`,
		interstitial: `${TEST_PUBLISHER}/4411468910`
	},
	android: {
		rewarded: `${TEST_PUBLISHER}/5224354917`,
		interstitial: `${TEST_PUBLISHER}/1033173712`
	}
};

/** Shortest time between any full-screen ad and the next interstitial. */
const INTERSTITIAL_GAP_MS = 2 * 60_000;
/** Wait after a failed load (offline, no fill) before asking again. */
const RETRY_MS = 60_000;

/** For the interface to read. Stays like this on the web, where there are no ads. */
export const ads = $state({
	/** Loaded, so it can be shown at once. */
	ready: { rewarded: false, interstitial: false } as Record<AdKind, boolean>,
	/** A full-screen ad covers the game. The page may not notice, so GameStage pauses the game. */
	showing: false
});

let sdk: AdMobModule | null = null;
let lastClosedAt = -Infinity;

const adUnit = (kind: AdKind): string =>
	AD_UNITS[Capacitor.getPlatform() === 'ios' ? 'ios' : 'android'][kind];

/** Asks for consent where the law requires it, starts the SDK and preloads both ads. */
export async function initAds(): Promise<void> {
	if (!Capacitor.isNativePlatform() || sdk || purchases.adsRemoved) return;
	try {
		const module = await import('@capacitor-community/admob');
		if (!(await canRequestAds(module))) return;
		await module.AdMob.initialize();
		sdk = module;
		void load('rewarded');
		void load('interstitial');
	} catch (error) {
		// The games work without ads; never break them for this.
		console.warn('[ads] not available', error);
	}
}

async function canRequestAds({ AdMob, AdmobConsentStatus }: AdMobModule): Promise<boolean> {
	try {
		let consent = await AdMob.requestConsentInfo();
		if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
			consent = await AdMob.showConsentForm();
		}
		return consent.canRequestAds;
	} catch (error) {
		// Unknown consent means no real ads until the next launch. The demo app ID has no
		// consent message of its own, so test ads may go on.
		console.warn('[ads] consent check failed', error);
		return adUnit('rewarded').startsWith(TEST_PUBLISHER);
	}
}

async function load(kind: AdKind): Promise<void> {
	if (!sdk) return;
	const options = { adId: adUnit(kind) };
	try {
		if (kind === 'rewarded') await sdk.AdMob.prepareRewardVideoAd(options);
		else await sdk.AdMob.prepareInterstitial(options);
		ads.ready[kind] = true;
	} catch (error) {
		console.warn(`[ads] ${kind} failed to load`, error);
		setTimeout(() => void load(kind), RETRY_MS);
	}
}

/** Shows a loaded ad and waits until it is closed. For a rewarded ad, true = reward earned. */
async function show(kind: AdKind): Promise<boolean> {
	if (!sdk || !ads.ready[kind] || ads.showing) return false;
	const { AdMob, InterstitialAdPluginEvents, RewardAdPluginEvents } = sdk;

	ads.showing = true;
	ads.ready[kind] = false;

	let close = () => {};
	const closed = new Promise<void>((resolve) => (close = resolve));
	let listeners: PluginListenerHandle[] = [];

	try {
		listeners = await Promise.all(
			kind === 'rewarded'
				? [
						AdMob.addListener(RewardAdPluginEvents.Dismissed, close),
						AdMob.addListener(RewardAdPluginEvents.FailedToShow, close)
					]
				: [
						AdMob.addListener(InterstitialAdPluginEvents.Dismissed, close),
						AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, close)
					]
		);
		// Resolves when the reward is earned / the interstitial opens, both before the ad is closed.
		// Rejects when a rewarded ad is closed early, or when an ad cannot be shown.
		if (kind === 'rewarded') await AdMob.showRewardVideoAd({ adId: adUnit(kind) });
		else await AdMob.showInterstitial({ adId: adUnit(kind) });
		await closed;
		return true;
	} catch (error) {
		console.info(`[ads] ${kind} ended early`, error);
		return false;
	} finally {
		for (const listener of listeners) void listener.remove();
		ads.showing = false;
		lastClosedAt = Date.now();
		void load(kind);
	}
}

/** Resolves true only when the player watched long enough to earn the reward. */
export function showRewardedAd(): Promise<boolean> {
	return show('rewarded');
}

/**
 * For natural breaks. Returns at once when the player has removed the ads, when none is loaded or
 * when the last one was too recent.
 */
export async function showInterstitialAd(): Promise<void> {
	if (purchases.adsRemoved) return;
	if (Date.now() - lastClosedAt < INTERSTITIAL_GAP_MS) return;
	await show('interstitial');
}
