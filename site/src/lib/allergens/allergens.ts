import { ALLERGENS, type Allergen, type Ingredient } from '../catalogue/catalogue';
import { ingredientOptions } from '../recipe/check';
import type { Recipe } from '../recipe/recipe';

export type RecipeAllergens = {
	// In the order of the list of allergens.
	allergens: Allergen[];
	// Ingredients the seed catalogue does not hold, so that nothing is known about what they contain.
	unknown: string[];
};

// What speaks against a household cooking a recipe: the allergens it avoids and the recipe may
// contain, and the ingredients nothing is known about.
export type Conflict = {
	allergens: Allergen[];
	unknown: string[];
};

/**
 * What a recipe may contain, with every alternative, every optional ingredient and every recipe it links
 * counted in. Its sides are recipes of their own and are not counted.
 */
export function allergensOf(
	recipe: Recipe,
	recipes: Map<string, Recipe>,
	seedCatalogue: Map<string, Ingredient>
): RecipeAllergens {
	const found = new Set<Allergen>();
	const unknown = new Set<string>();
	const seen = new Set<string>();
	const waiting: Recipe[] = [recipe];
	while (waiting.length > 0) {
		const current = waiting.pop();
		if (current === undefined || seen.has(current.title)) {
			continue;
		}
		seen.add(current.title);
		for (const { option } of ingredientOptions(current)) {
			if (option.target === 'recipe') {
				const linked = recipes.get(option.name);
				if (linked !== undefined) {
					waiting.push(linked);
				}
				continue;
			}
			const ingredient = seedCatalogue.get(option.name);
			if (ingredient === undefined) {
				unknown.add(option.name);
				continue;
			}
			for (const allergen of ingredient.allergens) {
				found.add(allergen);
			}
		}
	}
	return {
		allergens: ALLERGENS.filter((allergen) => found.has(allergen)),
		unknown: Array.from(unknown)
	};
}

/**
 * Why a household that avoids those allergens should not cook the recipe, or undefined when nothing speaks
 * against it. An ingredient nothing is known about speaks against it as soon as the household avoids anything.
 */
export function conflictOf(
	contained: RecipeAllergens,
	avoided: Allergen[]
): Conflict | undefined {
	if (avoided.length === 0) {
		return undefined;
	}
	const allergens = contained.allergens.filter((allergen) => avoided.includes(allergen));
	if (allergens.length === 0 && contained.unknown.length === 0) {
		return undefined;
	}
	return { allergens, unknown: contained.unknown };
}

/** The conflict of every recipe that has one, by the recipe's title. */
export function conflictsIn(
	recipes: Map<string, Recipe>,
	seedCatalogue: Map<string, Ingredient>,
	avoided: Allergen[]
): Map<string, Conflict> {
	const conflicts = new Map<string, Conflict>();
	for (const recipe of recipes.values()) {
		const conflict = conflictOf(allergensOf(recipe, recipes, seedCatalogue), avoided);
		if (conflict !== undefined) {
			conflicts.set(recipe.title, conflict);
		}
	}
	return conflicts;
}
