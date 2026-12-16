import type { Recipe } from '../recipe/recipe';
import { slugOf } from '../recipe/slug';
import type { SeedData } from './build';
import { loadSeedData } from './files';

function loadOrFail(): SeedData {
	const result = loadSeedData();
	if (!result.ok) {
		const lines = result.problems.map(
			(problem) => `${problem.file}:${problem.line}:${problem.column} ${problem.message}`
		);
		throw new Error(`the seed data has problems:\n${lines.join('\n')}`);
	}
	return result.data;
}

// Read once, when the site starts. A problem in the seed data stops the build, so a published site always has it.
export const seed: SeedData = loadOrFail();

export function recipeWithSlug(slug: string): Recipe | undefined {
	for (const recipe of seed.recipes.values()) {
		if (slugOf(recipe.title) === slug) {
			return recipe;
		}
	}
	return undefined;
}
