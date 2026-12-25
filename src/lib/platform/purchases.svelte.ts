/**
 * In-app purchases through StoreKit 2 and Google Play Billing, without a server of our own.
 * One product as an example: a one-time purchase that removes the ads. Android and iOS only.
 */
import { Capacitor } from '@capacitor/core';
import type { Transaction } from '@capgo/native-purchases';
import { readSetting, writeSetting } from '#lib/storage.ts';

/** Create a non-consumable (App Store) / one-time product (Google Play) with this ID. */
export const REMOVE_ADS = 'remove_ads';

type PurchasesModule = typeof import('@capgo/native-purchases');

/** For the interface to read. Stays like this on the web, where there is no store. */
export const purchases = $state({
	/** The store decides. The stored copy only keeps ads away before it has answered, and offline. */
	adsRemoved: readSetting('remove-ads') === 'owned',
	/** Formatted by the store in the player's currency, '' while there is nothing to buy. */
	price: ''
});

let store: PurchasesModule | null = null;

function setAdsRemoved(owned: boolean): void {
	purchases.adsRemoved = owned;
	writeSetting('remove-ads', owned ? 'owned' : '');
}

export async function initPurchases(): Promise<void> {
	if (!Capacitor.isNativePlatform() || store) return;
	try {
		const module = await import('@capgo/native-purchases');
		const { NativePurchases, PURCHASE_TYPE } = module;
		if (!(await NativePurchases.isBillingSupported()).isBillingSupported) return;
		store = module;

		// Purchases that finish later: approved by a parent, paid in cash, refunded.
		await NativePurchases.addListener('transactionUpdated', () => void refreshOwned());
		await refreshOwned();

		const { products } = await NativePurchases.getProducts({
			productIdentifiers: [REMOVE_ADS],
			productType: PURCHASE_TYPE.INAPP
		});
		purchases.price = products[0]?.priceString ?? '';
	} catch (error) {
		// Without a store (or before the product exists there) the offer simply isn't shown.
		console.warn('[purchases] not available', error);
	}
}

/** Android also lists purchases that still wait for payment ('1' = paid). */
const isPaid = (t: Transaction): boolean =>
	t.productIdentifier === REMOVE_ADS &&
	!t.verificationError &&
	(Capacitor.getPlatform() !== 'android' || t.purchaseState === '1');

/** Asks the store what this player owns. A failed question changes nothing. */
async function refreshOwned(): Promise<void> {
	if (!store) return;
	try {
		const found = await store.NativePurchases.getPurchases({
			productType: store.PURCHASE_TYPE.INAPP,
			onlyCurrentEntitlements: true
		});
		setAdsRemoved(found.purchases.some(isPaid));
	} catch (error) {
		console.warn('[purchases] could not read purchases', error);
	}
}

/** Opens the store's payment sheet. 'cancelled' covers a closed sheet and a payment still pending. */
export async function buyRemoveAds(): Promise<'bought' | 'cancelled' | 'failed'> {
	if (!store) return 'failed';
	try {
		await store.NativePurchases.purchaseProduct({
			productIdentifier: REMOVE_ADS,
			productType: store.PURCHASE_TYPE.INAPP
		});
	} catch (error) {
		console.info('[purchases] not completed', error);
		const { code = '', message = '' } = error as { code?: string; message?: string };
		return /cancel|pending/i.test(`${code} ${message}`) ? 'cancelled' : 'failed';
	}
	// The plugin only resolves for a paid, verified purchase, so don't ask again before granting it.
	setAdsRemoved(true);
	return 'bought';
}

/** For a new phone or a reinstall. Apple requires a button for this. */
export async function restorePurchases(): Promise<boolean> {
	try {
		await store?.NativePurchases.restorePurchases();
	} catch (error) {
		console.info('[purchases] restore not completed', error);
	}
	await refreshOwned();
	return purchases.adsRemoved;
}
