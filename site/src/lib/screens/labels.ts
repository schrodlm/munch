import type { MealPlan, MealSlot } from '../plan/plan';
import { scaleAmount } from '../recipe/lines';
import type { IngredientOption } from '../recipe/recipe';
import { formatAmount } from '../text/czech';
import { dayLabel } from '../text/dates';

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
