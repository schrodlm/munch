<script lang="ts">
	import { MEAL_TYPES, type MealType } from '#lib/recipe/recipe.ts';
	import { householdRecipeTitled } from '#lib/household/library.ts';
	import { editorPath, recipePath } from '#lib/screens/address.ts';
	import { conflictLabel } from '#lib/screens/labels.ts';
	import { matchesSearch, sortedByTitle } from '#lib/screens/recipes.ts';
	import { app } from '#lib/state/app.svelte.ts';

	const recipes = $derived(sortedByTitle(app.library.recipes.values()));
	const unfinished = $derived(app.library.household.filter((each) => each.recipe === undefined));

	let search = $state('');
	// No meal type picked means any.
	let mealType = $state<MealType | undefined>(undefined);

	const shown = $derived(recipes.filter((recipe) => matchesSearch(recipe, search, mealType)));
</script>

<h1>Recepty</h1>

<p><a href={editorPath(undefined)}>Přidat náš recept</a></p>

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
		{@const conflict = app.conflicts.get(recipe.title)}
		<li>
			<a href={recipePath(app.library, recipe.title)}>{recipe.title}</a>
			<small>
				{recipe.role}{#if recipe.timeMinutes !== undefined}, {recipe.timeMinutes} min{/if}{#if householdRecipeTitled(app.library, recipe.title) !== undefined},
					náš recept{/if}
			</small>
			{#if conflict !== undefined}
				<strong>{conflictLabel(conflict)}</strong>
			{/if}
		</li>
	{:else}
		<li>Nic neodpovídá.</li>
	{/each}
</ul>

{#if unfinished.length > 0}
	<h2>Rozpracované</h2>
	<p>Tyto naše recepty mají chyby, a proto je zatím nejde naplánovat.</p>
	<ul>
		{#each unfinished as each (each.id)}
			<li><a href={editorPath(each.id)}>{each.title ?? 'Recept bez názvu'}</a></li>
		{/each}
	</ul>
{/if}
