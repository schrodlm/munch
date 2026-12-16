import { MEAL_TYPES, type MealType } from '../recipe/recipe';

export const MAX_DAYS = 7;
export const MAX_PEOPLE = 5;
// How many days one cooking is spread over at most when its recipe does not say how long it keeps.
export const DEFAULT_KEEPS_FOR_DAYS = 3;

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

/** The meal types the plan covers, in the order of the day. */
export function coveredMealTypes(plan: MealPlan): MealType[] {
	return MEAL_TYPES.filter((mealType) => plan.mealTypes.includes(mealType));
}

/** Every slot of the plan, day by day. */
export function slotsOf(plan: MealPlan): MealSlot[] {
	const slots: MealSlot[] = [];
	for (let day = 0; day < plan.days; day += 1) {
		for (const mealType of coveredMealTypes(plan)) {
			slots.push({ day, mealType });
		}
	}
	return slots;
}

export function cookedFor(cooking: Cooking): MealSlot {
	return cooking.feeds[0];
}

export function feedsSlot(cooking: Cooking, slot: MealSlot): boolean {
	return cooking.feeds.some((fed) => sameSlot(fed, slot));
}

/** The cookings that feed a slot: those cooked for it first, then those it eats the rest of. */
export function cookingsIn(plan: MealPlan, slot: MealSlot): Cooking[] {
	const cooked = plan.cookings.filter((cooking) => sameSlot(cookedFor(cooking), slot));
	const leftovers = plan.cookings.filter(
		(cooking) => !sameSlot(cookedFor(cooking), slot) && feedsSlot(cooking, slot)
	);
	return [...cooked, ...leftovers];
}

/** The later slots that could eat what is left of a cooking: within the days the food keeps, and not marked as not cooking. */
export function slotsForLeftovers(plan: MealPlan, cooking: Cooking, keepsForDays: number): MealSlot[] {
	const cooked = cookedFor(cooking);
	const later: MealSlot[] = [];
	let afterCooked = false;
	for (const slot of slotsOf(plan)) {
		if (afterCooked && slot.day - cooked.day < keepsForDays && !isNotCooking(plan, slot)) {
			later.push(slot);
		}
		if (sameSlot(slot, cooked)) {
			afterCooked = true;
		}
	}
	return later;
}

/** The note of a slot marked as not cooking, or undefined for a slot that is cooked for. */
export function notCookingNote(plan: MealPlan, slot: MealSlot): string | undefined {
	const entry = plan.notCooking.find((each) => sameSlot(each.slot, slot));
	return entry === undefined ? undefined : entry.note;
}

export function isNotCooking(plan: MealPlan, slot: MealSlot): boolean {
	return notCookingNote(plan, slot) !== undefined;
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
