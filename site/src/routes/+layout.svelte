<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>munch</title>
	<link rel="icon" href={favicon} />
</svelte:head>

<header>munch</header>

<main>
	{@render children()}
</main>
