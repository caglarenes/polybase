<!-- Unknown address or a failed load: say so and offer the way back. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Button from '#lib/components/Button.svelte';
	import { t } from '#lib/messages.ts';
</script>

<svelte:head>
	<title>{page.status}</title>
</svelte:head>

<main class="grid h-full place-items-center bg-paper p-safe text-ink">
	<div class="flex flex-col items-center px-6 text-center">
		<h1 class="font-display text-4xl font-semibold">
			{page.status === 404 ? t().notFound : t().wentWrong}
		</h1>
		<p class="mt-2 mb-6 text-ink-soft">
			{page.status === 404 ? t().notFoundNote : page.error?.message}
		</p>
		<div class="w-56">
			<Button kind="ink" href={resolve('/')}>{t().backToGames}</Button>
		</div>
	</div>
</main>
