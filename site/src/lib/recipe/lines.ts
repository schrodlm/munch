import type { Amount, IngredientOption, Recipe } from './recipe';

// One ingredient of a recipe as the list above its steps shows it. The first option is the default one.
type IngredientLine = {
	options: IngredientOption[];
	optional: boolean;
};

/** The ingredients of a recipe for the list above its steps: an ingredient used in several steps is one line. */
export function ingredientLines(recipe: Recipe): IngredientLine[] {
	const lines: IngredientLine[] = [];
	for (const step of recipe.steps) {
		for (const piece of step.pieces) {
			if (piece.kind !== 'ingredient') {
				continue;
			}
			const earlier = lines.find((line) => canMerge(line, piece.options, piece.optional));
			if (earlier === undefined) {
				lines.push({ options: piece.options, optional: piece.optional });
			} else {
				earlier.options = [mergedOption(earlier.options[0], piece.options[0])];
			}
		}
	}
	return lines;
}

// What a household can change on a recipe in its meal plan.
type RecipeChoices = {
	// Ingredients with alternatives, each with every option; the first option is the default.
	alternatives: IngredientOption[][];
	// Names of the optional ingredients.
	optional: string[];
};

/** Lists each ingredient with alternatives and each optional ingredient once, by the name of its default option. */
export function choicesOf(recipe: Recipe): RecipeChoices {
	const alternatives: IngredientOption[][] = [];
	const optional: string[] = [];
	for (const step of recipe.steps) {
		for (const piece of step.pieces) {
			if (piece.kind !== 'ingredient') {
				continue;
			}
			const name = piece.options[0].name;
			if (piece.optional && !optional.includes(name)) {
				optional.push(name);
			}
			const listed = alternatives.some((options) => options[0].name === name);
			if (piece.options.length > 1 && !listed) {
				alternatives.push(piece.options);
			}
		}
	}
	return { alternatives, optional };
}

export function scaleAmount(amount: Amount, factor: number): Amount {
	return { low: amount.low * factor, high: amount.high * factor, unit: amount.unit };
}

/** Two uses merge only when both are the same single ingredient with amounts in the same unit. */
function canMerge(line: IngredientLine, options: IngredientOption[], optional: boolean): boolean {
	if (line.options.length !== 1 || options.length !== 1 || line.optional !== optional) {
		return false;
	}
	const one = line.options[0];
	const other = options[0];
	return (
		one.target === other.target &&
		one.name === other.name &&
		one.amount !== undefined &&
		other.amount !== undefined &&
		one.amount.unit === other.amount.unit
	);
}

function mergedOption(one: IngredientOption, other: IngredientOption): IngredientOption {
	if (one.amount === undefined || other.amount === undefined) {
		return one;
	}
	return {
		target: one.target,
		name: one.name,
		shown: one.shown,
		amount: {
			low: one.amount.low + other.amount.low,
			high: one.amount.high + other.amount.high,
			unit: one.amount.unit
		},
		note: one.note
	};
}
