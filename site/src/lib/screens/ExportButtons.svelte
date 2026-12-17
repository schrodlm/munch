<script lang="ts">
	import { outlineText, type Outline } from '#lib/export/outline.ts';

	let { outline }: { outline: Outline } = $props();

	const isEmpty = $derived(outline.sections.length === 0);
	let result = $state('');

	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(outlineText(outline));
			result = 'Zkopírováno.';
		} catch {
			// A browser may refuse the clipboard, for example on a page not served over HTTPS.
			result = 'Prohlížeč kopírování nedovolil.';
		}
	}
</script>

<div class="screen">
	<p>
		<button onclick={copy} disabled={isEmpty}>Zkopírovat jako text</button>
		{result}
	</p>
</div>

<style>
	@media print {
		.screen {
			display: none;
		}
	}
</style>
