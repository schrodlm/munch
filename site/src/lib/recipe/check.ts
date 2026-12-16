import { convertsToMeasure, type Ingredient } from '../catalogue/catalogue';
import type { Problem } from '../problem';
import type { IngredientOption, Recipe, Role } from './recipe';

const SIDE_ROLE: Role = 'příloha';

type PlacedOption = {
	line: number;
	option: IngredientOption;
};

/** Checks what a parsed recipe points at: ingredients in the catalogue, and linked recipes and sides among the recipes. */
export function checkRecipe(
	recipe: Recipe,
	catalogue: Map<string, Ingredient>,
	recipesByTitle: Map<string, Recipe>
): Problem[] {
	const problems: Problem[] = [];

	// The parsed recipe does not keep the lines of its header, so what concerns the header is reported on line 1.
	for (const side of recipe.sides) {
		const sideRecipe = recipesByTitle.get(side);
		if (sideRecipe === undefined) {
			problems.push(problemOnLine(1, `the side '${side}' does not exist`));
		} else if (sideRecipe.role !== SIDE_ROLE) {
			problems.push(
				problemOnLine(1, `the side '${side}' has the role '${sideRecipe.role}', not '${SIDE_ROLE}'`)
			);
		}
	}

	for (const { line, option } of ingredientOptions(recipe)) {
		if (option.target === 'recipe') {
			if (!recipesByTitle.has(option.name)) {
				problems.push(problemOnLine(line, `the linked recipe '${option.name}' does not exist`));
			}
			continue;
		}
		const ingredient = catalogue.get(option.name);
		if (ingredient === undefined) {
			problems.push(problemOnLine(line, `'${option.name}' is not in the ingredient catalogue`));
		} else if (option.amount !== undefined && option.amount.unit === '') {
			problems.push(problemOnLine(line, `'${option.name}' has an amount without a unit`));
		} else if (option.amount !== undefined && !convertsToMeasure(ingredient, option.amount.unit)) {
			const known = [ingredient.measure, ...ingredient.per.keys()].join(', ');
			problems.push(
				problemOnLine(
					line,
					`'${option.name}' is written in '${option.amount.unit}', but the catalogue converts only: ${known}`
				)
			);
		}
	}

	if (linksBackTo(recipe.title, recipe, recipesByTitle, new Set())) {
		problems.push(
			problemOnLine(1, `the recipe links to itself, directly or through other recipes`)
		);
	}
	return problems;
}

function problemOnLine(line: number, message: string): Problem {
	return { line, column: 1, message };
}

/** Every ingredient option of the recipe, alternatives included, with the line of its step. */
function ingredientOptions(recipe: Recipe): PlacedOption[] {
	const placed: PlacedOption[] = [];
	for (const step of recipe.steps) {
		for (const piece of step.pieces) {
			if (piece.kind !== 'ingredient') {
				continue;
			}
			for (const option of piece.options) {
				placed.push({ line: step.line, option });
			}
		}
	}
	return placed;
}

function linksBackTo(
	target: string,
	recipe: Recipe,
	recipesByTitle: Map<string, Recipe>,
	visited: Set<string>
): boolean {
	for (const title of linkedTitles(recipe)) {
		if (title === target) {
			return true;
		}
		const linked = recipesByTitle.get(title);
		if (linked !== undefined && !visited.has(title)) {
			visited.add(title);
			if (linksBackTo(target, linked, recipesByTitle, visited)) {
				return true;
			}
		}
	}
	return false;
}

function linkedTitles(recipe: Recipe): string[] {
	const titles = [...recipe.sides];
	for (const { option } of ingredientOptions(recipe)) {
		if (option.target === 'recipe') {
			titles.push(option.name);
		}
	}
	return titles;
}
