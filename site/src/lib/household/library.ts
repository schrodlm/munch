import { measureNamed, type Ingredient, type Measure } from '../catalogue/catalogue';
import type { Problem } from '../problem';
import { checkRecipe, ingredientOptions, type PlacedOption } from '../recipe/check';
import { parseRecipe } from '../recipe/parse';
import type { Recipe } from '../recipe/recipe';
import { slugOf } from '../recipe/slug';
import type { SeedData } from '../seed/build';

const OTHER_SECTION = 'ostatní';
const MEASURE_WITHOUT_AMOUNT: Measure = 'ks';

// A household recipe as it is kept: the text its author wrote.
export type SavedRecipe = {
	id: string;
	text: string;
};

export type HouseholdRecipe = {
	id: string;
	text: string;
	// Undefined while the text cannot be read as a recipe.
	title: string | undefined;
	// The recipe as it can be planned and shopped for. Undefined while a problem stops that.
	recipe: Recipe | undefined;
	problems: Problem[];
	// What its author should know, without it stopping anything.
	notes: Problem[];
};

/** The seed data together with what the household added to it on this device. */
export type Library = SeedData & {
	household: HouseholdRecipe[];
};

type ReadRecipe = {
	entry: HouseholdRecipe;
	recipe: Recipe;
};

/**
 * Reads the household's recipes and puts those without a problem among the seed recipes.
 * An ingredient the catalogue lacks gets a stand-in there, so that the shopping list can add it up.
 */
export function buildLibrary(seed: SeedData, saved: SavedRecipe[]): Library {
	const recipes = new Map(seed.recipes);
	const household: HouseholdRecipe[] = [];
	const read: ReadRecipe[] = [];

	for (const each of saved) {
		const entry: HouseholdRecipe = { ...each, title: undefined, recipe: undefined, problems: [], notes: [] };
		household.push(entry);
		const result = parseRecipe(each.text);
		if (!result.ok) {
			entry.problems = result.problems;
			continue;
		}
		entry.title = result.recipe.title;
		const clash = titleClash(result.recipe.title, recipes);
		if (clash !== undefined) {
			entry.problems = [clash];
			continue;
		}
		recipes.set(result.recipe.title, result.recipe);
		read.push({ entry, recipe: result.recipe });
	}

	// The stand-ins come from every recipe that could be read, also from one taken out below, so that
	// the measure of an ingredient does not change when another recipe gets a problem.
	const catalogue = withStandIns(seed.catalogue, read);

	// A recipe with a problem is taken out, which can leave another one linking to nothing.
	// So the rest is checked again until a round takes nothing out.
	let sound = read;
	let tookOut = true;
	while (tookOut) {
		for (const { entry, recipe } of sound) {
			entry.notes = standInNotes(recipe, seed.catalogue, catalogue);
			entry.problems = checkRecipe(recipe, catalogue, recipes);
		}
		const stillSound = sound.filter(({ entry }) => entry.problems.length === 0);
		tookOut = stillSound.length < sound.length;
		for (const { entry, recipe } of sound) {
			if (entry.problems.length > 0) {
				recipes.delete(recipe.title);
			}
		}
		sound = stillSound;
	}

	for (const { entry, recipe } of sound) {
		entry.recipe = recipe;
	}
	return { recipes, catalogue, household };
}

/** The seed catalogue with a stand-in for every ingredient these recipes use and it lacks. */
function withStandIns(
	seedCatalogue: Map<string, Ingredient>,
	read: ReadRecipe[]
): Map<string, Ingredient> {
	const catalogue = new Map(seedCatalogue);
	for (const [name, measure] of standInMeasures(read, seedCatalogue)) {
		catalogue.set(name, {
			name,
			section: OTHER_SECTION,
			measure,
			unit: measure,
			per: new Map(),
			staple: false,
			allergens: []
		});
	}
	return catalogue;
}

/** The household recipe that can be planned under that title, if there is one. */
export function householdRecipeTitled(library: Library, title: string): HouseholdRecipe | undefined {
	return library.household.find((each) => each.recipe !== undefined && each.recipe.title === title);
}

// Recipes are kept and linked by title, and a recipe offered to the shared set gets its web address from it.
function titleClash(title: string, recipes: Map<string, Recipe>): Problem | undefined {
	const slug = slugOf(title);
	if (slug === '') {
		return onFirstLine(`the title '${title}' has no letter or digit to make a web address from`);
	}
	for (const other of recipes.keys()) {
		if (slugOf(other) === slug) {
			return onFirstLine(`there already is a recipe called '${other}'; give this one another title`);
		}
	}
	return undefined;
}

/** The uses of ingredients that the seed catalogue lacks, with the line of each. */
function missingOptions(recipe: Recipe, seedCatalogue: Map<string, Ingredient>): PlacedOption[] {
	return ingredientOptions(recipe).filter(
		({ option }) => option.target === 'ingredient' && !seedCatalogue.has(option.name)
	);
}

/** The measure each missing ingredient is added up in: the one its first amount is written in, or pieces without any. */
function standInMeasures(
	read: ReadRecipe[],
	seedCatalogue: Map<string, Ingredient>
): Map<string, Measure> {
	const measures = new Map<string, Measure>();
	const withoutAmount = new Set<string>();
	for (const { recipe } of read) {
		for (const { option } of missingOptions(recipe, seedCatalogue)) {
			const measure = option.amount === undefined ? undefined : measureNamed(option.amount.unit);
			if (measure === undefined) {
				withoutAmount.add(option.name);
			} else if (!measures.has(option.name)) {
				measures.set(option.name, measure);
			}
		}
	}
	for (const name of withoutAmount) {
		if (!measures.has(name)) {
			measures.set(name, MEASURE_WITHOUT_AMOUNT);
		}
	}
	return measures;
}

/** One note for each ingredient of the recipe that has only a stand-in in the catalogue. */
function standInNotes(
	recipe: Recipe,
	seedCatalogue: Map<string, Ingredient>,
	catalogue: Map<string, Ingredient>
): Problem[] {
	const notes: Problem[] = [];
	const noted = new Set<string>();
	for (const { line, option } of missingOptions(recipe, seedCatalogue)) {
		const standIn = catalogue.get(option.name);
		if (standIn === undefined || noted.has(option.name)) {
			continue;
		}
		noted.add(option.name);
		notes.push({
			line,
			column: 1,
			message: `'${option.name}' is not in the ingredient catalogue: it is bought under '${OTHER_SECTION}' and its amount can only be written in ${standIn.measure}`
		});
	}
	return notes;
}

function onFirstLine(message: string): Problem {
	return { line: 1, column: 1, message };
}
