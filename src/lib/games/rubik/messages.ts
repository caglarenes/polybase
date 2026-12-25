import { messages } from '#lib/i18n.svelte.ts';

export const t = messages(
	{
		title: 'Rubik’s Cube',
		description: 'A real 3D scene with @pixi/3d',
		moves: 'Moves',
		state: 'Status',
		stateBusy: 'Turning',
		stateSolved: 'Solved',
		stateMixed: 'Mixed',
		controls: 'Drag to turn the cube, pinch or scroll to zoom',
		U: 'Top',
		D: 'Bottom',
		L: 'Left',
		R: 'Right',
		F: 'Front',
		B: 'Back',
		clockwise: (face: string) => `${face} face, clockwise`,
		counterClockwise: (face: string) => `${face} face, counter-clockwise`,
		scramble: 'Scramble',
		solve: 'Solve',
		reset: 'Reset',
		solved: 'Cube solved!',
		solvedIn: (moves: number) => `It took you ${moves} ${moves === 1 ? 'move' : 'moves'}.`,
		again: 'Again'
	},
	{
		tr: {
			title: 'Rubik Küp',
			description: '@pixi/3d ile gerçek 3D sahne',
			moves: 'Hamle',
			state: 'Durum',
			stateBusy: 'Dönüyor',
			stateSolved: 'Çözüldü',
			stateMixed: 'Karışık',
			controls: 'Küpü çevirmek için sürükle, yakınlaşmak için iki parmağını ya da tekerleği kullan',
			U: 'Üst',
			D: 'Alt',
			L: 'Sol',
			R: 'Sağ',
			F: 'Ön',
			B: 'Arka',
			clockwise: (face) => `${face} yüz, saat yönünde`,
			counterClockwise: (face) => `${face} yüz, saat yönünün tersine`,
			scramble: 'Karıştır',
			solve: 'Çöz',
			reset: 'Sıfırla',
			solved: 'Küp çözüldü!',
			solvedIn: (moves) => `${moves} hamlede çözdün.`,
			again: 'Tekrar'
		}
	}
);
