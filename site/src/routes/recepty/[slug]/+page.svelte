<script lang="ts">
	import { editorCopyPath } from '#lib/screens/address.ts';
	import RecipeView from '#lib/screens/RecipeView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<RecipeView recipe={data.recipe} />

<p><a href={editorCopyPath(data.recipe.title)}>Upravit jako náš recept</a></p>
