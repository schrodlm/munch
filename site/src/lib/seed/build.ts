import { parseCatalogueSection, type Ingredient } from '../catalogue/catalogue';
import type { Problem } from '../problem';
import { checkRecipe } from '../recipe/check';
import { parseRecipe } from '../recipe/parse';
import type { Recipe } from '../recipe/recipe';
import { slugOf } from '../recipe/slug';

export type SeedData = {
	recipes: Map<string, Recipe>;
	catalogue: Map<string, Ingredient>;
};

export type FileProblem = {
	file: string;
	line: number;
	column: number;
	message: string;
};

export type SeedResult = { ok: true; data: SeedData } | { ok: false; problems: FileProblem[] };

type RecipeFile = {
	file: string;
	recipe: Recipe;
};

const CATALOGUE_FILE_ENDING = '.yaml';

/**
 * Turns the texts of the catalogue files and the recipe files, each keyed by its path,
 * into the seed data, or into every problem found in them.
 */
export function buildSeedData(
	catalogueTexts: Record<string, string>,
	recipeTexts: Record<string, string>
): SeedResult {
	const all: FileProblem[] = [];

	const catalogue = new Map<string, Ingredient>();
	for (const [file, text] of Object.entries(catalogueTexts)) {
		const found: Problem[] = [];
		for (const ingredient of parseCatalogueSection(text, sectionOf(file), found)) {
			const earlier = catalogue.get(ingredient.name);
			if (earlier === undefined) {
				catalogue.set(ingredient.name, ingredient);
			} else {
				found.push({
					line: 1,
					column: 1,
					message: `'${ingredient.name}' is already in the section '${earlier.section}'`
				});
			}
		}
		addFileProblems(all, file, found);
	}

	const recipes = new Map<string, Recipe>();
	const recipeFiles: RecipeFile[] = [];
	for (const [file, text] of Object.entries(recipeTexts)) {
		const result = parseRecipe(text);
		if (!result.ok) {
			addFileProblems(all, file, result.problems);
			continue;
		}
		const recipe = result.recipe;
		// The web address of a recipe is made from its title, so two titles may not come out the same.
		const earlier = recipeFiles.find((other) => slugOf(other.recipe.title) === slugOf(recipe.title));
		if (slugOf(recipe.title) === '') {
			const message = `the title '${recipe.title}' has no letter or digit to make a web address from`;
			addFileProblems(all, file, [{ line: 1, column: 1, message }]);
		} else if (earlier === undefined) {
			recipes.set(recipe.title, recipe);
			recipeFiles.push({ file, recipe });
		} else {
			const message = `the title '${recipe.title}' gives the same web address as '${earlier.recipe.title}' in ${earlier.file}`;
			addFileProblems(all, file, [{ line: 1, column: 1, message }]);
		}
	}

	// A recipe is checked only once every recipe is read, because it may link to any of them.
	for (const { file, recipe } of recipeFiles) {
		addFileProblems(all, file, checkRecipe(recipe, catalogue, recipes));
	}

	if (all.length > 0) {
		return { ok: false, problems: all };
	}
	return { ok: true, data: { recipes, catalogue } };
}

function addFileProblems(all: FileProblem[], file: string, found: Problem[]): void {
	for (const problem of found) {
		all.push({ file, line: problem.line, column: problem.column, message: problem.message });
	}
}

/** The shop section is the name of the catalogue file: ".../zelenina.yaml" holds "zelenina". */
function sectionOf(file: string): string {
	const name = file.slice(file.lastIndexOf('/') + 1).normalize('NFC');
	return name.slice(0, -CATALOGUE_FILE_ENDING.length);
}
