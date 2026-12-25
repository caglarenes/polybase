/**
 * Native-only features. Every plugin call is guarded by Capacitor.isNativePlatform(),
 * and plugins are loaded lazily, so the web build never touches them.
 */
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

export const isNative = (): boolean => Capacitor.isNativePlatform();
export const platformName = (): string => Capacitor.getPlatform(); // 'web' | 'android' | 'ios'

export type HapticKind = 'tap' | 'turn' | 'success';

export async function haptic(kind: HapticKind = 'tap'): Promise<void> {
	if (!Capacitor.isNativePlatform()) return;
	try {
		const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
		if (kind === 'success') await Haptics.notification({ type: NotificationType.Success });
		else await Haptics.impact({ style: kind === 'turn' ? ImpactStyle.Medium : ImpactStyle.Light });
	} catch {
		// Haptics are a nicety; never break the game for them.
	}
}

/**
 * Keeps the clock and battery icons readable over a light or dark screen. Until the page has loaded
 * they follow the device (`style` in capacitor.config.ts).
 */
export async function setSystemBars(background: 'light' | 'dark'): Promise<void> {
	if (!Capacitor.isNativePlatform()) return;
	try {
		const style = background === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
		await SystemBars.setStyle({ style });
	} catch {
		/* older native shell */
	}
}

/**
 * Android hardware back button. `onBack` returns true when it handled the event;
 * otherwise the app is sent to the background (like a native app's root screen).
 */
export async function onHardwareBack(onBack: () => boolean): Promise<() => void> {
	if (!Capacitor.isNativePlatform()) return () => {};
	const { App } = await import('@capacitor/app');
	const handle = await App.addListener('backButton', () => {
		if (!onBack()) void App.minimizeApp();
	});
	return () => void handle.remove();
}
