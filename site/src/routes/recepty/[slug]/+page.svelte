<script lang="ts">
	import RecipeView from '#lib/screens/RecipeView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<RecipeView recipe={data.recipe} />
