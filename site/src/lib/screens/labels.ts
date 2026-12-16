import type { MealPlan, MealSlot } from '../plan/plan';
import { scaleAmount } from '../recipe/lines';
import type { IngredientOption } from '../recipe/recipe';
import { openLines, type ShoppingLine, type ShoppingList, type Tick } from '../shopping/list';
import type { ExtraItem } from '../state/storage';
import { formatAmount } from '../text/czech';
import { dayLabel } from '../text/dates';

export const USUALLY_AT_HOME_HEADING = 'Typicky doma';
export const EXTRAS_HEADING = 'Další';

export function slotLabel(plan: MealPlan, slot: MealSlot): string {
	return `${dayLabel(plan.startDate, slot.day)} – ${slot.mealType}`;
}

/** An ingredient option as a cook reads it: "2 ks cibule (nahrubo)", or "sůl" when it has no amount. */
export function optionLabel(option: IngredientOption, factor: number): string {
	const amount =
		option.amount === undefined ? '' : `${formatAmount(scaleAmount(option.amount, factor))} `;
	const note = option.note === undefined ? '' : ` (${option.note})`;
	return `${amount}${option.name}${note}`;
}

/** The form of an ingredient's name written into a step, with a capital letter when it opens the step. */
export function shownName(option: IngredientOption, opensStep: boolean): string {
	const name = option.shown === undefined ? option.name : option.shown;
	return opensStep ? name.charAt(0).toUpperCase() + name.slice(1) : name;
}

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

/** The shopping list as plain text to copy: what is still to buy, section by section, without what is ticked off. */
export function shoppingListText(list: ShoppingList, ticks: Tick[], extras: ExtraItem[]): string {
	const rows: string[] = [];
	for (const section of list.sections) {
		const labels = openLines(section.lines, ticks).map(lineLabel);
		rows.push(...sectionRows(section.section, labels));
	}
	rows.push(...sectionRows(USUALLY_AT_HOME_HEADING, openLines(list.usuallyAtHome, ticks).map(lineLabel)));
	const openExtras = extras.filter((extra) => !extra.ticked).map((extra) => extra.text);
	rows.push(...sectionRows(EXTRAS_HEADING, openExtras));
	return rows.join('\n').trimEnd();
}

/** A heading, its items and an empty row, or nothing for a section without items. */
function sectionRows(heading: string, items: string[]): string[] {
	if (items.length === 0) {
		return [];
	}
	return [heading.toUpperCase(), ...items.map((item) => `- ${item}`), ''];
}
