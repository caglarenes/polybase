<!-- A number or word in the HudBar, under its label. -->
<script lang="ts">
	interface Props {
		label: string;
		value: string | number;
		/** Something the player should look at. */
		bad?: boolean;
	}

	let { label, value, bad = false }: Props = $props();
</script>

<div class="leading-tight">
	<dt class="text-xs text-ink-soft">{label}</dt>
	<dd class="font-semibold tabular-nums {bad ? 'text-bad' : ''}">{value}</dd>
</div>
