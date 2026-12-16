<script lang="ts">
	import { onMount } from 'svelte';
	import favicon from '#lib/assets/favicon.svg';
	import { app } from '#lib/state/app.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The browser's storage does not exist while the page is built, so it is read only once the page runs in a browser.
	onMount(() => {
		app.load();
	});

	$effect(() => {
		app.save();
	});
</script>

<svelte:head>
	<title>munch</title>
	<link rel="icon" href={favicon} />
</svelte:head>

<header>
	<strong>munch</strong>
</header>

<main>
	{@render children()}
</main>

<style>
	:global(body) {
		margin: 0 auto;
		padding: 0 0.75rem 3rem;
		max-width: 46rem;
		font-family: system-ui, sans-serif;
		line-height: 1.45;
	}

	:global(input, select, button) {
		font: inherit;
	}

	:global(input[type='number']) {
		width: 3.5rem;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
		align-items: baseline;
		padding: 0.75rem 0;
		border-bottom: 1px solid;
	}

	@media print {
		header {
			display: none;
		}
	}
</style>
