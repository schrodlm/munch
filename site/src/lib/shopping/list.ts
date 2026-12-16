import { toMeasure, type Ingredient } from '../catalogue/catalogue';
import { servingsOf, type Cooking, type MealPlan } from '../plan/plan';
import type { IngredientOption, IngredientPiece, Recipe } from '../recipe/recipe';
import type { SeedData } from '../seed/build';

// The order a shop is walked in; a section missing here goes last.
const SECTION_ORDER = [
	'ovoce',
	'zelenina',
	'pečivo',
	'maso',
	'ryby',
	'mléčné',
	'trvanlivé',
	'konzervy',
	'koření',
	'nápoje',
	'doma'
];
const SPICE_SECTION = 'koření';
const PIECE = 'ks';
const WHOLE_PIECE = 1;
const GRAMS_OR_MILLILITRES_STEP = 10;
// 27 × (7 / 3) comes out as 63.00000000000001; this keeps such a sum from rounding up to 64.
const ROUNDING_TOLERANCE = 1e-9;

export type ShoppingLine = {
	ingredient: Ingredient;
	// In the ingredient's shopping measure, rounded up. Undefined when no recipe gives an amount, or for a spice.
	amount: number | undefined;
	// For an ingredient weighed in grams but picked up by the piece: how many pieces cover the amount.
	pieces: number | undefined;
	// Titles of the recipes in the meal plan that need the ingredient.
	sources: string[];
};

export type ShoppingSection = {
	section: string;
	lines: ShoppingLine[];
};

export type ShoppingList = {
	sections: ShoppingSection[];
	// Staples and ingredients used only "to taste".
	usuallyAtHome: ShoppingLine[];
	// Recipes the meal plan needs that do not exist.
	missingRecipes: string[];
};

// A line the household ticked off, with the amount it had then. No amount means the line had none.
export type Tick = {
	name: string;
	amount: number | undefined;
};

type Total = {
	ingredient: Ingredient;
	amount: number;
	hasAmount: boolean;
	sources: string[];
};

/** Adds up what the cookings of a meal plan need, one total per ingredient. */
class IngredientTotals {
	private readonly seed: SeedData;
	private readonly totalsByName = new Map<string, Total>();
	readonly missingRecipes: string[] = [];

	constructor(seed: SeedData) {
		this.seed = seed;
	}

	addCooking(cooking: Cooking, servings: number): void {
		const recipe = this.seed.recipes.get(cooking.recipe);
		if (recipe === undefined) {
			this.noteMissing(cooking.recipe);
			return;
		}
		this.addRecipe(recipe, servings, cooking.recipe, cooking);
	}

	all(): Total[] {
		return Array.from(this.totalsByName.values());
	}

	/**
	 * `source` is the recipe of the meal plan this belongs to. `choices` is its cooking, and is left out
	 * for a linked recipe: what the household picked on a recipe does not reach into the recipes it links.
	 */
	private addRecipe(
		recipe: Recipe,
		servings: number,
		source: string,
		choices: Cooking | undefined
	): void {
		const scale = servings / recipe.servings;
		for (const step of recipe.steps) {
			for (const piece of step.pieces) {
				if (piece.kind !== 'ingredient') {
					continue;
				}
				const option = chosenOption(piece, choices);
				if (option === undefined) {
					continue;
				}
				if (option.target === 'recipe') {
					this.addLinkedRecipe(option, scale, source);
				} else {
					this.addIngredient(option, scale, source);
				}
			}
		}
	}

	private addLinkedRecipe(option: IngredientOption, scale: number, source: string): void {
		const linked = this.seed.recipes.get(option.name);
		if (linked === undefined) {
			this.noteMissing(option.name);
			return;
		}
		if (option.amount === undefined) {
			throw new Error(`the link to '${option.name}' has no amount, which the parser does not let through`);
		}
		// A range counts as its upper end.
		this.addRecipe(linked, option.amount.high * scale, source, undefined);
	}

	private addIngredient(option: IngredientOption, scale: number, source: string): void {
		const ingredient = this.seed.catalogue.get(option.name);
		if (ingredient === undefined) {
			throw new Error(`'${option.name}' is not in the ingredient catalogue`);
		}
		let total = this.totalsByName.get(option.name);
		if (total === undefined) {
			total = { ingredient, amount: 0, hasAmount: false, sources: [] };
			this.totalsByName.set(option.name, total);
		}
		if (!total.sources.includes(source)) {
			total.sources.push(source);
		}
		if (option.amount === undefined) {
			return;
		}
		// A range counts as its upper end.
		const amount = toMeasure(ingredient, option.amount.high * scale, option.amount.unit);
		if (amount === undefined) {
			throw new Error(
				`'${option.name}' cannot be converted from '${option.amount.unit}' to ${ingredient.measure}`
			);
		}
		total.amount += amount;
		total.hasAmount = true;
	}

	private noteMissing(recipe: string): void {
		if (!this.missingRecipes.includes(recipe)) {
			this.missingRecipes.push(recipe);
		}
	}
}

export function computeShoppingList(plan: MealPlan, seed: SeedData): ShoppingList {
	const totals = new IngredientTotals(seed);
	for (const cooking of plan.cookings) {
		const servings = servingsOf(plan, cooking);
		if (servings > 0) {
			totals.addCooking(cooking, servings);
		}
	}
	const lines = splitIntoSections(totals.all());
	return {
		sections: lines.sections,
		usuallyAtHome: lines.usuallyAtHome,
		missingRecipes: totals.missingRecipes
	};
}

function chosenOption(
	piece: IngredientPiece,
	choices: Cooking | undefined
): IngredientOption | undefined {
	const defaultOption = piece.options[0];
	if (choices === undefined) {
		return piece.optional ? undefined : defaultOption;
	}
	if (piece.optional && !choices.optionalOn.includes(defaultOption.name)) {
		return undefined;
	}
	const chosenName = choices.chosenAlternatives[defaultOption.name];
	const chosen = piece.options.find((option) => option.name === chosenName);
	return chosen === undefined ? defaultOption : chosen;
}

function splitIntoSections(totals: Total[]): {
	sections: ShoppingSection[];
	usuallyAtHome: ShoppingLine[];
} {
	const usuallyAtHome: ShoppingLine[] = [];
	const linesBySection = new Map<string, ShoppingLine[]>();
	for (const total of totals) {
		const line = toLine(total);
		if (total.ingredient.staple || !total.hasAmount) {
			usuallyAtHome.push(line);
			continue;
		}
		const lines = linesBySection.get(total.ingredient.section);
		if (lines === undefined) {
			linesBySection.set(total.ingredient.section, [line]);
		} else {
			lines.push(line);
		}
	}

	const sections: ShoppingSection[] = [];
	for (const [section, lines] of linesBySection) {
		lines.sort(compareByName);
		sections.push({ section, lines });
	}
	sections.sort((one, other) => sectionRank(one.section) - sectionRank(other.section));
	usuallyAtHome.sort(compareByName);
	return { sections, usuallyAtHome };
}

function toLine(total: Total): ShoppingLine {
	const ingredient = total.ingredient;
	const sources = total.sources;
	if (!total.hasAmount || ingredient.section === SPICE_SECTION) {
		return { ingredient, amount: undefined, pieces: undefined, sources };
	}
	if (ingredient.measure === PIECE) {
		return { ingredient, amount: roundUp(total.amount, WHOLE_PIECE), pieces: undefined, sources };
	}
	const weightOfPiece = ingredient.unit === PIECE ? ingredient.per.get(PIECE) : undefined;
	if (weightOfPiece === undefined) {
		const amount = roundUp(total.amount, GRAMS_OR_MILLILITRES_STEP);
		return { ingredient, amount, pieces: undefined, sources };
	}
	// Bought by the piece: whole pieces, and the amount is what those pieces weigh.
	const pieces = roundUp(total.amount / weightOfPiece, WHOLE_PIECE);
	return { ingredient, amount: pieces * weightOfPiece, pieces, sources };
}

function roundUp(value: number, step: number): number {
	return Math.ceil(value / step - ROUNDING_TOLERANCE) * step;
}

function sectionRank(section: string): number {
	const rank = SECTION_ORDER.indexOf(section);
	return rank === -1 ? SECTION_ORDER.length : rank;
}

function compareByName(one: ShoppingLine, other: ShoppingLine): number {
	return one.ingredient.name.localeCompare(other.ingredient.name, 'cs');
}

/** A line counts as ticked off while it needs no more than when it was ticked; a meal plan that grew reopens it. */
export function isTicked(line: ShoppingLine, ticks: Tick[]): boolean {
	const tick = ticks.find((each) => each.name === line.ingredient.name);
	if (tick === undefined) {
		return false;
	}
	if (line.amount === undefined) {
		return true;
	}
	return tick.amount !== undefined && line.amount <= tick.amount;
}

export function openLines(lines: ShoppingLine[], ticks: Tick[]): ShoppingLine[] {
	return lines.filter((line) => !isTicked(line, ticks));
}

/** Every ticked line of the list, section by section, what is usually at home last. */
export function tickedLines(list: ShoppingList, ticks: Tick[]): ShoppingLine[] {
	const ticked: ShoppingLine[] = [];
	for (const section of list.sections) {
		ticked.push(...section.lines.filter((line) => isTicked(line, ticks)));
	}
	ticked.push(...list.usuallyAtHome.filter((line) => isTicked(line, ticks)));
	return ticked;
}
