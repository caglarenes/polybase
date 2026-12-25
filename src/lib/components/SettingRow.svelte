<!-- One line of the lobby's settings: what it is on the left, the control on the right. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		note?: string;
		children?: Snippet;
	}

	let { label, note, children }: Props = $props();
</script>

<div
	class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-rule py-4"
	role="group"
	aria-label={label}
>
	<div class="min-w-36 flex-1">
		<h2 class="font-semibold">{label}</h2>
		{#if note}
			<p class="text-sm text-ink-soft" aria-live="polite">{note}</p>
		{/if}
	</div>
	{@render children?.()}
</div>
