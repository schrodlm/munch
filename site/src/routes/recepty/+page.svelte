<script lang="ts">
	import { resolve } from '$app/paths';
	import { MEAL_TYPES, type MealType } from '#lib/recipe/recipe.ts';
	import { slugOf } from '#lib/recipe/slug.ts';
	import { matchesSearch, sortedByTitle } from '#lib/screens/recipes.ts';
	import { seed } from '#lib/seed/seed.ts';

	const recipes = sortedByTitle(seed.recipes.values());

	let search = $state('');
	// No meal type picked means any.
	let mealType = $state<MealType | undefined>(undefined);

	const shown = $derived(recipes.filter((recipe) => matchesSearch(recipe, search, mealType)));
</script>

<h1>Recepty</h1>

<p>
	<label>Hledat <input type="search" bind:value={search} /></label>
	<label>
		Jídlo
		<select bind:value={mealType}>
			<option value={undefined}>vše</option>
			{#each MEAL_TYPES as each (each)}
				<option value={each}>{each}</option>
			{/each}
		</select>
	</label>
</p>

<ul>
	{#each shown as recipe (recipe.title)}
		<li>
			<a href={resolve('/recepty/[slug]', { slug: slugOf(recipe.title) })}>{recipe.title}</a>
			<small>
				{recipe.role}{#if recipe.timeMinutes !== undefined}, {recipe.timeMinutes} min{/if}
			</small>
		</li>
	{:else}
		<li>Nic neodpovídá.</li>
	{/each}
</ul>
