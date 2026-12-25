<!-- Two or three choices side by side, one of them on. -->
<script lang="ts" generics="Value extends string">
	interface Props {
		options: Record<Value, string>;
		value: Value;
		onchange: (value: Value) => void;
	}

	let { options, value, onchange }: Props = $props();
</script>

<div class="flex rounded-full border-2 border-ink p-0.5">
	{#each Object.entries(options) as [Value, string][] as [option, label] (option)}
		<button
			type="button"
			class="h-10 rounded-full px-3.5 text-sm font-semibold transition sm:px-4 {option === value
				? 'bg-ink text-paper'
				: 'text-ink-soft hover:text-ink'}"
			aria-pressed={option === value}
			onclick={() => onchange(option)}
		>
			{label}
		</button>
	{/each}
</div>
