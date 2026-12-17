<script lang="ts">
	import {
		addCooking,
		chooseAlternative,
		removeCooking,
		setFeeds,
		setOptional
	} from '#lib/plan/edit.ts';
	import {
		cookedFor,
		DEFAULT_KEEPS_FOR_DAYS,
		feedsSlot,
		sameSlot,
		servingsOf,
		slotsForLeftovers,
		type Cooking,
		type MealSlot
	} from '#lib/plan/plan.ts';
	import { choicesOf } from '#lib/recipe/lines.ts';
	import { app } from '#lib/state/app.svelte.ts';
	import { wordedUnit } from '#lib/text/czech.ts';
	import { recipePath } from './address.ts';
	import { conflictLabel, slotLabel } from './labels.ts';
	import { slotHasSide } from './recipes.ts';

	let { cooking, slot }: { cooking: Cooking; slot: MealSlot } = $props();

	const recipe = $derived(app.library.recipes.get(cooking.recipe));
	const conflict = $derived(app.conflicts.get(cooking.recipe));
	const isLeftover = $derived(!sameSlot(cookedFor(cooking), slot));
	const servings = $derived(servingsOf(app.plan, cooking));
	const choices = $derived(recipe === undefined ? undefined : choicesOf(recipe));
	const missesSide = $derived(
		recipe !== undefined && recipe.needsSide && !slotHasSide(app.plan, slot, app.library.recipes)
	);
	const laterSlots = $derived(
		slotsForLeftovers(app.plan, cooking, recipe?.keepsForDays ?? DEFAULT_KEEPS_FOR_DAYS)
	);
	const hasAdjustments = $derived(
		choices !== undefined &&
			(choices.alternatives.length > 0 || choices.optional.length > 0 || laterSlots.length > 0)
	);
</script>

<div class="cooking">
	{#if recipe === undefined}
		<span>{cooking.recipe} (recept už neexistuje)</span>
		<button onclick={() => removeCooking(app.plan, cooking.id)}>Odebrat</button>
	{:else}
		<a href={recipePath(app.library, recipe.title)}>{recipe.title}</a>
		{#if conflict !== undefined}
			<strong>{conflictLabel(conflict)}</strong>
		{/if}
		{#if isLeftover}
			<small>zbytek z {slotLabel(app.plan, cookedFor(cooking))}</small>
			<button onclick={() => setFeeds(cooking, slot, false)}>Nejíst zbytek</button>
		{:else}
			<small>
				vaří se {servings} {wordedUnit('porce', servings)}{#if cooking.proposed}, navrženo{/if}
			</small>
			<button onclick={() => removeCooking(app.plan, cooking.id)}>Odebrat</button>

			{#if missesSide}
				<p>
					Chybí příloha:
					{#each recipe.sides as side (side)}
						<button onclick={() => addCooking(app.plan, side, slot)}>{side}</button>
					{/each}
				</p>
			{/if}

			{#if choices !== undefined && hasAdjustments}
				<details>
					<summary>Úpravy a zbytky</summary>
					{#each choices.alternatives as options (options[0].name)}
						<p>
							<label>
								Místo: {options[0].name}
								<select
									value={cooking.chosenAlternatives[options[0].name] ?? options[0].name}
									onchange={(event) =>
										chooseAlternative(cooking, options[0].name, event.currentTarget.value)}
								>
									{#each options as option (option.name)}
										<option value={option.name}>{option.name}</option>
									{/each}
								</select>
							</label>
						</p>
					{/each}
					{#each choices.optional as name (name)}
						<p>
							<label>
								<input
									type="checkbox"
									checked={cooking.optionalOn.includes(name)}
									onchange={(event) => setOptional(cooking, name, event.currentTarget.checked)}
								/>
								přidat volitelné: {name}
							</label>
						</p>
					{/each}
					{#each laterSlots as later (`${later.day} ${later.mealType}`)}
						<p>
							<label>
								<input
									type="checkbox"
									checked={feedsSlot(cooking, later)}
									onchange={(event) => setFeeds(cooking, later, event.currentTarget.checked)}
								/>
								uvařit víc a sníst i {slotLabel(app.plan, later)}
							</label>
						</p>
					{/each}
				</details>
			{/if}
		{/if}
	{/if}
</div>

<style>
	.cooking {
		margin: 0.5rem 0;
	}

	details p {
		margin: 0.25rem 0 0.25rem 1rem;
	}
</style>
