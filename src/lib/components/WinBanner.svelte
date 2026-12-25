<!-- Takes the place of a game's controls once it is won (see `result` in GameStage). -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/messages.ts';
	import Button from './Button.svelte';

	interface Props {
		title: string;
		detail: string;
		actionLabel: string;
		onaction: () => void;
	}

	let { title, detail, actionLabel, onaction }: Props = $props();
</script>

<div
	class="mx-auto w-full max-w-xl px-3 pb-3 transition duration-300 ease-out sm:pb-4 motion-safe:starting:translate-y-4 motion-safe:starting:opacity-0"
>
	<div class="border-t-2 border-ink pt-2" role="status">
		<p class="font-display text-2xl leading-tight font-semibold tracking-tight">{title}</p>
		<p class="text-ink-soft">{detail}</p>
	</div>
	<div class="mt-2 grid grid-cols-2 gap-2">
		<Button href={resolve('/')}>{t().backToGames}</Button>
		<Button kind="game" onclick={onaction}>{actionLabel}</Button>
	</div>
</div>
