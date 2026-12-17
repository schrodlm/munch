<script lang="ts">
	import { lineLabel } from '#lib/shopping/labels.ts';
	import type { ShoppingLine } from '#lib/shopping/list.ts';
	import { app } from '#lib/state/app.svelte.ts';

	let { line, ticked }: { line: ShoppingLine; ticked: boolean } = $props();
</script>

<li>
	<label>
		<input
			type="checkbox"
			checked={ticked}
			onchange={(event) => app.setTicked(line, event.currentTarget.checked)}
		/>
		{lineLabel(line)}
	</label>
	<details>
		<summary>z čeho</summary>
		{line.sources.join(', ')}
	</details>
</li>

<style>
	li {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1rem;
		align-items: baseline;
	}

	details {
		font-size: smaller;
	}

	@media print {
		details {
			display: none;
		}
	}
</style>
