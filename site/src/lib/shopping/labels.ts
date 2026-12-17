import type { ShoppingLine } from './list';

export const USUALLY_AT_HOME_HEADING = 'Typicky doma';
export const EXTRAS_HEADING = 'Další';

/** A line of the shopping list: "cibule 4 ks (asi 600 g)", "mrkev 330 g", or the name alone. */
export function lineLabel(line: ShoppingLine): string {
	const ingredient = line.ingredient;
	if (line.amount === undefined) {
		return ingredient.name;
	}
	if (line.pieces !== undefined) {
		return `${ingredient.name} ${line.pieces} ks (asi ${line.amount} ${ingredient.measure})`;
	}
	return `${ingredient.name} ${line.amount} ${ingredient.measure}`;
}
