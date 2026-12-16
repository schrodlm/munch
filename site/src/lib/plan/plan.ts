import type { MealType } from '../recipe/recipe';

export const MAX_DAYS = 7;
export const MAX_PEOPLE = 5;

export type MealSlot = {
	// Days count from 0, the plan's start date.
	day: number;
	mealType: MealType;
};

// One preparation of a recipe. It is cooked for the first slot it feeds; the others eat what is left.
export type Cooking = {
	id: string;
	recipe: string;
	feeds: MealSlot[];
	// For an ingredient with alternatives: the name of its default ingredient and the name of the one picked instead.
	chosenAlternatives: Record<string, string>;
	// Names of optional ingredients the household switched on.
	optionalOn: string[];
};

export type PeopleOverride = {
	slot: MealSlot;
	people: number;
};

export type NotCooking = {
	slot: MealSlot;
	note: string;
};

export type MealPlan = {
	// The first day as YYYY-MM-DD.
	startDate: string;
	days: number;
	people: number;
	mealTypes: MealType[];
	peopleOverrides: PeopleOverride[];
	notCooking: NotCooking[];
	cookings: Cooking[];
};

export function sameSlot(one: MealSlot, other: MealSlot): boolean {
	return one.day === other.day && one.mealType === other.mealType;
}

/** Says whether the plan has the slot: its day is within the plan and its meal type is covered. */
export function coversSlot(plan: MealPlan, slot: MealSlot): boolean {
	return slot.day >= 0 && slot.day < plan.days && plan.mealTypes.includes(slot.mealType);
}

export function isNotCooking(plan: MealPlan, slot: MealSlot): boolean {
	return plan.notCooking.some((entry) => sameSlot(entry.slot, slot));
}

export function peopleIn(plan: MealPlan, slot: MealSlot): number {
	const override = plan.peopleOverrides.find((entry) => sameSlot(entry.slot, slot));
	return override === undefined ? plan.people : override.people;
}

/** One serving for each person in every slot the cooking feeds. Slots the plan does not have or marks as not cooking are left out. */
export function servingsOf(plan: MealPlan, cooking: Cooking): number {
	let servings = 0;
	for (const slot of cooking.feeds) {
		if (coversSlot(plan, slot) && !isNotCooking(plan, slot)) {
			servings += peopleIn(plan, slot);
		}
	}
	return servings;
}
