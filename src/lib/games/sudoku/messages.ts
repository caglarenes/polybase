import { messages } from '#lib/i18n.svelte.ts';

export const t = messages(
	{
		title: 'Sudoku',
		description: 'A 2D board drawn with PixiJS',
		time: 'Time',
		empty: 'Empty',
		mistakes: 'Clashes',
		write: (digit: number) => `Write ${digit}`,
		erase: 'Erase',
		hint: 'Hint',
		watchAd: 'Watch an ad',
		adLoading: 'Ad is loading',
		newGame: 'New game',
		solved: 'Solved!',
		solvedIn: (time: string) => `You finished it in ${time}.`
	},
	{
		tr: {
			title: 'Sudoku',
			description: 'PixiJS ile çizilen 2D tahta',
			time: 'Süre',
			empty: 'Boş',
			mistakes: 'Hata',
			write: (digit) => `${digit} yaz`,
			erase: 'Sil',
			hint: 'İpucu',
			watchAd: 'Reklam izle',
			adLoading: 'Yükleniyor',
			newGame: 'Yeni oyun',
			solved: 'Tebrikler!',
			solvedIn: (time) => `Sudoku’yu ${time} sürede çözdün.`
		}
	}
);
