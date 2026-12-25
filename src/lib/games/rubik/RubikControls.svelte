<!-- Rubik controls: face turns + scramble / solve / reset. DOM only, talks to the engine over the bus. -->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { EventBus } from '#lib/engine/EventBus.ts';
	import { FACE_COLORS } from './colors.ts';
	import type { Face, RubikEvents } from './events.ts';
	import { rubikHud } from './hud.svelte.ts';
	import { t } from './messages.ts';

	interface Props {
		bus: EventBus<RubikEvents>;
		onscramble: () => void;
	}

	let { bus, onscramble }: Props = $props();

	const faces: { face: Face; whiteText?: boolean }[] = [
		{ face: 'U' },
		{ face: 'D' },
		{ face: 'L' },
		{ face: 'R', whiteText: true },
		{ face: 'F', whiteText: true },
		{ face: 'B', whiteText: true }
	];

	function turn(face: Face, prime: boolean) {
		bus.emit('rubik:turn', { face, prime });
	}
</script>

<div class="mx-auto w-full max-w-xl px-3 pt-1 pb-3 sm:pb-4">
	<!-- A strip of the cube: every sticker turns its own face, the lower row the other way round. -->
	<div
		class="grid grid-cols-6 gap-1.5 rounded-2xl bg-[#15171c] p-1.5 ring-1 ring-rule transition dark:bg-black {rubikHud.busy
			? 'opacity-50'
			: ''}"
	>
		{#each [false, true] as prime (prime)}
			{#each faces as { face, whiteText } (face)}
				<button
					type="button"
					style:background-color={FACE_COLORS[face]}
					class="h-12 touch-manipulation rounded-lg text-xl font-bold transition select-none hover:brightness-95 active:scale-90 disabled:pointer-events-none {whiteText
						? 'text-white'
						: 'text-on-tile'}"
					disabled={rubikHud.busy}
					aria-label={prime ? t().counterClockwise(t()[face]) : t().clockwise(t()[face])}
					onclick={() => turn(face, prime)}
				>
					{face}{prime ? '′' : ''}
				</button>
			{/each}
		{/each}
	</div>

	<div class="mt-2 grid grid-cols-3 gap-2">
		<Button onclick={() => bus.emit('rubik:reset')}>{t().reset}</Button>
		<Button disabled={rubikHud.busy || rubikHud.solved} onclick={() => bus.emit('rubik:solve')}>
			{t().solve}
		</Button>
		<Button kind="game" disabled={rubikHud.busy} onclick={onscramble}>{t().scramble}</Button>
	</div>
</div>
