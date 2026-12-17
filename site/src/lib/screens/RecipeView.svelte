<script lang="ts">
	import { resolve } from '$app/paths';
	import { allergensOf } from '#lib/allergens/allergens.ts';
	import { addCooking } from '#lib/plan/edit.ts';
	import { slotsOf } from '#lib/plan/plan.ts';
	import { ingredientLines } from '#lib/recipe/lines.ts';
	import type { Recipe } from '#lib/recipe/recipe.ts';
	import { seed } from '#lib/seed/seed.ts';
	import { app } from '#lib/state/app.svelte.ts';
	import { formatAmount, wordedUnit } from '#lib/text/czech.ts';
	import { recipePath } from './address.ts';
	import { conflictLabel, optionLabel, shownName, slotLabel } from './labels.ts';

	const MAX_SERVINGS = 20;

	let { recipe }: { recipe: Recipe } = $props();

	// Only the seed catalogue says what an ingredient contains.
	const contained = $derived(allergensOf(recipe, app.library.recipes, seed.catalogue));
	const conflict = $derived(app.conflicts.get(recipe.title));

	const lines = $derived(ingredientLines(recipe));

	// SvelteKit keeps this component when the reader moves from one recipe to another, so what the reader
	// did here is remembered with the title of the recipe it was done on and ignored on any other.
	let asked = $state<{ title: string; servings: number } | undefined>(undefined);
	let added = $state<{ title: string; slot: string } | undefined>(undefined);

	const servings = $derived(
		asked !== undefined && asked.title === recipe.title ? asked.servings : recipe.servings
	);
	const factor = $derived(servings / recipe.servings);
	const addedTo = $derived(added !== undefined && added.title === recipe.title ? added.slot : '');

	const slots = $derived(slotsOf(app.plan));
	let slotIndex = $state(0);

	function askFor(written: string): void {
		const wanted = Number(written);
		if (Number.isFinite(wanted) && wanted > 0) {
			asked = { title: recipe.title, servings: wanted };
		}
	}

	function addToPlan(): void {
		const slot = slots[slotIndex];
		if (slot === undefined) {
			return;
		}
		addCooking(app.plan, recipe.title, slot);
		added = { title: recipe.title, slot: slotLabel(app.plan, slot) };
	}
</script>

<svelte:head>
	<title>{recipe.title} – munch</title>
</svelte:head>

<h1>{recipe.title}</h1>

<p>
	{recipe.role}{#if recipe.mealTypes.length > 0}, {recipe.mealTypes.join(', ')}{/if}{#if recipe.timeMinutes !== undefined},
		{recipe.timeMinutes} min{/if}{#if recipe.activeTimeMinutes !== undefined}
		(z toho {recipe.activeTimeMinutes} min práce){/if}{#if recipe.cuisine !== undefined}, kuchyně {recipe.cuisine}{/if}
</p>

<p>
	Alergeny: {contained.allergens.length > 0 ? contained.allergens.join(', ') : 'žádné'}{#if contained.unknown.length > 0};
		neznáme je u: {contained.unknown.join(', ')}{/if}
	{#if conflict !== undefined}
		<strong>Pro vaši domácnost nevhodné ({conflictLabel(conflict)}).</strong>
	{/if}
</p>

{#if recipe.note !== undefined}
	<p>{recipe.note}</p>
{/if}

{#if app.loaded}
	<p>
		{#if slots.length > 0}
			<label>
				Do jídelníčku na
				<select bind:value={slotIndex}>
					{#each slots as slot, index (index)}
						<option value={index}>{slotLabel(app.plan, slot)}</option>
					{/each}
				</select>
			</label>
			<button onclick={addToPlan}>Přidat</button>
		{/if}
		{#if addedTo !== ''}
			Přidáno na {addedTo}. <a href={resolve('/')}>Otevřít jídelníček</a>
		{/if}
	</p>
{/if}

<h2>Suroviny</h2>

<p>
	<label>
		Porcí
		<input
			type="number"
			min="1"
			max={MAX_SERVINGS}
			value={servings}
			oninput={(event) => askFor(event.currentTarget.value)}
		/>
	</label>
</p>

<ul>
	{#each lines as line, index (index)}
		<li>
			{#each line.options as option, optionIndex (optionIndex)}
				{#if optionIndex > 0}
					<em> nebo </em>
				{/if}
				{#if option.target === 'recipe'}
					<a href={recipePath(app.library, option.name)}>{optionLabel(option, factor)}</a>
				{:else}
					{optionLabel(option, factor)}
				{/if}
			{/each}
			{#if line.optional}
				<small>(volitelné)</small>
			{/if}
		</li>
	{/each}
</ul>

<h2>Postup</h2>

<ol>
	{#each recipe.steps as step (step.line)}
		<li>
			{#each step.pieces as piece, index (index)}
				{#if piece.kind === 'text'}
					{piece.value}
				{:else if piece.kind === 'timer'}
					<strong>{formatAmount(piece.amount)}</strong>
				{:else}
					<strong>{shownName(piece.options[0], index === 0)}</strong>
				{/if}
			{/each}
		</li>
	{/each}
</ol>

{#if recipe.sides.length > 0}
	<p>
		{recipe.needsSide ? 'Vyžaduje přílohu:' : 'Hodí se k tomu:'}
		{#each recipe.sides as side, index (side)}
			{#if index > 0},
			{/if}
			<a href={recipePath(app.library, side)}>{side}</a>
		{/each}
	</p>
{/if}

{#if recipe.keepsForDays !== undefined}
	<p>Vydrží {recipe.keepsForDays} {wordedUnit('dny', recipe.keepsForDays)}. {recipe.storage ?? ''}</p>
{/if}

{#if recipe.source !== undefined}
	<p>
		<small>
			Zdroj:
			{#if recipe.source.startsWith('http')}
				<a href={recipe.source}>{recipe.source}</a>{:else}{recipe.source}{/if}{#if recipe.licence !== undefined}, licence {recipe.licence}{/if}
		</small>
	</p>
{/if}
