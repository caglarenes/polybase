<!-- Lobby cover: a half-solved board lying on the table with the pencil still on it. -->
<script lang="ts">
	import { createProjection } from '../projection.ts';
	import { PALETTES } from './colors.ts';
	import { colOf, rowOf, sameUnit } from './sudokuLogic.ts';

	const colors = PALETTES.light;
	const CELL = 44;
	const SIZE = CELL * 9;
	/** Thickness of the board. */
	const DEPTH = 16;

	// prettier-ignore
	const clues = [
		5, 3, 0, 0, 7, 0, 0, 0, 0,
		6, 0, 0, 1, 9, 5, 0, 0, 0,
		0, 9, 8, 0, 0, 0, 0, 6, 0,
		8, 0, 0, 0, 6, 0, 0, 0, 3,
		4, 0, 0, 8, 0, 3, 0, 0, 1,
		7, 0, 0, 0, 2, 0, 0, 0, 6,
		0, 6, 0, 0, 0, 0, 2, 8, 0,
		0, 0, 0, 4, 1, 9, 0, 0, 5,
		0, 0, 0, 0, 8, 0, 0, 7, 9
	];
	/** Digits the player has written, by cell. */
	const written: Record<number, number> = {
		2: 4,
		3: 6,
		5: 8,
		10: 7,
		11: 2,
		18: 1,
		28: 5,
		29: 9,
		37: 2,
		40: 5
	};
	const selected = 40;

	const project = createProjection(-24, 52);
	const origin = project([0, 0, 0]);
	const ex = project([1, 0, 0]);
	const ez = project([0, 0, 1]);
	/** Maps flat board coordinates (x right, y down) onto the tilted top of the board. */
	const onBoard = `matrix(${ex.x} ${ex.y} ${ez.x} ${ez.y} ${origin.x} ${origin.y})`;

	const corner = (x: number, y: number, z: number) => {
		const p = project([x, y, z]);
		return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
	};
	const h = SIZE / 2;
	const side = (x1: number, z1: number, x2: number, z2: number) =>
		[corner(x1, 0, z1), corner(x2, 0, z2), corner(x2, -DEPTH, z2), corner(x1, -DEPTH, z1)].join(
			' '
		);

	const cells = clues.map((clue, i) => ({
		x: colOf(i) * CELL - h,
		y: rowOf(i) * CELL - h,
		digit: clue || written[i],
		clue: clue !== 0,
		fill:
			i === selected
				? colors.selected
				: (clue || written[i]) === written[selected]
					? colors.sameDigit
					: sameUnit(i, selected)
						? colors.peer
						: null
	}));
	const lines = Array.from({ length: 8 }, (_, i) => i + 1);
</script>

<svg viewBox="-268 -212 536 440" aria-hidden="true">
	<g transform="translate(10 30)" opacity="0.15">
		<rect x={-h} y={-h} width={SIZE} height={SIZE} rx="6" fill="#15171c" transform={onBoard} />
	</g>
	<g stroke="#15171c" stroke-width="3" stroke-linejoin="round">
		<polygon points={side(-h, h, h, h)} fill="#cfd1d6" />
		<polygon points={side(-h, -h, -h, h)} fill="#b4b7bf" />
	</g>

	<g transform={onBoard}>
		<rect x={-h} y={-h} width={SIZE} height={SIZE} fill={colors.board} />
		{#each cells as cell, i (i)}
			{#if cell.fill}
				<rect x={cell.x} y={cell.y} width={CELL} height={CELL} fill={cell.fill} />
			{/if}
		{/each}
		{#each lines as n (n)}
			{const at = n * CELL - h}
			{const box = n % 3 === 0}
			<path
				d="M{at} {-h}V{h}M{-h} {at}H{h}"
				stroke={box ? colors.thickLine : colors.thinLine}
				stroke-width={box ? 4 : 1.5}
			/>
		{/each}
		<rect
			x={-h}
			y={-h}
			width={SIZE}
			height={SIZE}
			fill="none"
			stroke="#15171c"
			stroke-width="5"
			stroke-linejoin="round"
		/>
		<g font-size="29" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif">
			{#each cells as cell, i (i)}
				{#if cell.digit}
					<text
						x={cell.x + CELL / 2}
						y={cell.y + CELL / 2 + 10}
						font-weight={cell.clue ? 700 : 500}
						fill={i === selected ? colors.onSelected : cell.clue ? colors.given : colors.entered}
					>
						{cell.digit}
					</text>
				{/if}
			{/each}
		</g>
	</g>

	<!-- The pencil, pointing at the digit it has just written. -->
	<g transform="translate(15 13) rotate(33)">
		<path
			d="M10 22 L52 10 H262 V30 H52 Z"
			fill="#15171c"
			opacity="0.16"
			transform="translate(-2 9)"
		/>
		<g stroke="#15171c" stroke-width="3" stroke-linejoin="round">
			<path d="M0 12 L44 0 V24 Z" fill="#f3d3a4" />
			<path d="M44 0 H214 V24 H44 Z" fill="#ffb81f" />
			<path d="M214 0 H236 V24 H214 Z" fill="#c9ccd4" />
			<path d="M236 1 H252 Q260 1 260 12 Q260 23 252 23 H236 Z" fill="#f4908a" />
		</g>
		<path d="M0 12 L15 7.9 V16.1 Z" fill="#15171c" />
		<path d="M46 8 H213" stroke="#ffe08a" stroke-width="4" />
		<path d="M46 16.5 H213" stroke="#15171c" stroke-width="1.5" opacity="0.5" />
		<path d="M221 1 V23 M229 1 V23" stroke="#15171c" stroke-width="1.5" />
	</g>
</svg>
