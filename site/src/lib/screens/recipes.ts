import { cookingsIn, type MealPlan, type MealSlot } from '../plan/plan';
import { SIDE_ROLE, type MealType, type Recipe } from '../recipe/recipe';
import { slugOf } from '../recipe/slug';

export function sortedByTitle(recipes: Iterable<Recipe>): Recipe[] {
	return Array.from(recipes).sort((one, other) => one.title.localeCompare(other.title, 'cs'));
}

/** What a slot of that meal type can be filled with: the dishes written for it, and every side. */
export function recipesForSlot(recipes: Recipe[], mealType: MealType): Recipe[] {
	return recipes.filter((recipe) => recipe.role === SIDE_ROLE || recipe.mealTypes.includes(mealType));
}

/** Says whether a recipe matches what was typed and the meal type picked; no meal type means any. */
export function matchesSearch(recipe: Recipe, search: string, mealType: MealType | undefined): boolean {
	// Compared through the address form, so that "ryze" finds "Rýže".
	const titleMatches = slugOf(recipe.title).includes(slugOf(search));
	return titleMatches && (mealType === undefined || recipe.mealTypes.includes(mealType));
}

export function slotHasSide(plan: MealPlan, slot: MealSlot, recipes: Map<string, Recipe>): boolean {
	return cookingsIn(plan, slot).some((cooking) => recipes.get(cooking.recipe)?.role === SIDE_ROLE);
}
