<!-- Top of a game screen: the way back, the name and the game's numbers (see Stat). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { t } from '#lib/messages.ts';

	interface Props {
		title: string;
		children?: Snippet;
	}

	let { title, children }: Props = $props();
</script>

<header class="flex items-center gap-3 px-3 pt-2 pb-1 sm:gap-4 sm:px-5 sm:pt-4">
	<a
		href={resolve('/')}
		class="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink transition hover:bg-ink/8 active:scale-95"
		aria-label={t().backToGames}
	>
		<svg viewBox="0 0 20 20" class="size-5" aria-hidden="true">
			<path
				d="M16 10H4.5M9.5 4.5 4 10l5.5 5.5"
				fill="none"
				stroke="currentColor"
				stroke-width="2.25"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	</a>
	<h1
		class="min-w-0 truncate font-display text-2xl font-semibold tracking-tight sm:text-3xl sideways:sr-only"
	>
		{title}
	</h1>
	<dl class="ml-auto flex shrink-0 gap-4 text-right sm:gap-6">
		{@render children?.()}
	</dl>
</header>
