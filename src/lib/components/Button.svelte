<!-- The one button shape of the app. With `href` it is a link that looks the same. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `game`: the main action, in the game's colour. `ink`: the main action elsewhere. */
		kind?: 'game' | 'ink' | 'plain';
		href?: string;
		disabled?: boolean;
		onclick?: () => void;
		children: Snippet;
	}

	let { kind = 'plain', href, disabled = false, onclick, children }: Props = $props();

	const kinds = {
		game: 'bg-(--game-color) text-on-tile hover:brightness-95',
		ink: 'bg-ink text-paper hover:opacity-85',
		plain: 'border-2 border-ink text-ink hover:bg-ink/8'
	} as const;
	const look = $derived(
		`flex h-12 touch-manipulation flex-col items-center justify-center rounded-full px-3 text-center leading-tight font-semibold transition select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-35 ${kinds[kind]}`
	);
</script>

{#if href}
	<a {href} class={look}>{@render children()}</a>
{:else}
	<button type="button" class={look} {disabled} {onclick}>{@render children()}</button>
{/if}
