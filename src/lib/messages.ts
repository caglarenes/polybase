/** Texts of the lobby and the shared components. Each game keeps its own in messages.ts. */
import { messages } from './i18n.svelte.ts';

export const t = messages(
	{
		intro:
			'Two example games that run from one codebase on the web, Android and iOS. The README shows how to add your own.',
		games: 'Games',
		backToGames: 'Back to the games',
		loading: 'Loading',
		engineFailed: 'The graphics engine could not start',

		appearance: 'Appearance',
		auto: 'Auto',
		light: 'Light',
		dark: 'Dark',
		language: 'Language',
		renderer: 'Renderer',
		rendererChoice: 'Games open with this choice.',
		rendererLast: (name: string) => `The last game ran on ${name}.`,
		rendererMissing: 'No WebGPU on this device, games open with WebGL.',

		removeAds: 'Remove ads',
		removeAdsNote: 'No ads between games, and hints are free.',
		removeAdsOwned: 'Ads are removed. Thank you!',
		restore: 'Restore purchase',
		restoreNothing: 'No earlier purchase found.',
		purchaseFailed:
			'The purchase did not go through. If you were charged, choose Restore purchase.',

		platform: 'Platform',
		resolution: 'Resolution',
		pixelRatio: 'Pixel ratio',
		openScenes: 'Open Pixi scenes',
		lastError: (message: string) => `Last error: ${message}`,

		notFound: 'There is no such page',
		notFoundNote: 'The address may have changed or been mistyped.',
		wentWrong: 'Something went wrong'
	},
	{
		tr: {
			intro:
				'Web, Android ve iOS’ta aynı kodla çalışan iki örnek oyun. Kendi oyununu eklemek için README’deki adımları izle.',
			games: 'Oyunlar',
			backToGames: 'Oyunlara dön',
			loading: 'Yükleniyor',
			engineFailed: 'Grafik motoru başlatılamadı',

			appearance: 'Görünüm',
			auto: 'Otomatik',
			light: 'Açık',
			dark: 'Koyu',
			language: 'Dil',
			renderer: 'Çizim motoru',
			rendererChoice: 'Oyunlar bu seçimle açılır.',
			rendererLast: (name) => `Son oyun ${name} ile çalıştı.`,
			rendererMissing: 'Bu cihazda WebGPU yok, oyunlar WebGL ile açılır.',

			removeAds: 'Reklamları kaldır',
			removeAdsNote: 'Oyun aralarında reklam çıkmaz, ipuçları ücretsiz olur.',
			removeAdsOwned: 'Reklamlar kaldırıldı. Teşekkürler!',
			restore: 'Satın almayı geri yükle',
			restoreNothing: 'Daha önce yapılmış bir satın alma bulunamadı.',
			purchaseFailed: 'Satın alma tamamlanmadı. Ücret alındıysa satın almayı geri yükle.',

			platform: 'Platform',
			resolution: 'Çözünürlük',
			pixelRatio: 'Piksel oranı',
			openScenes: 'Açık Pixi sahnesi',
			lastError: (message) => `Son hata: ${message}`,

			notFound: 'Bu sayfa yok',
			notFoundNote: 'Adres değişmiş ya da yanlış yazılmış olabilir.',
			wentWrong: 'Bir şeyler ters gitti'
		}
	}
);
