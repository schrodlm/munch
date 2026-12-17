import { nextId } from '../id';
import type { MealType } from '../recipe/recipe';
import {
	cookedFor,
	coversSlot,
	MAX_DAYS,
	MAX_PEOPLE,
	sameSlot,
	type Cooking,
	type MealPlan,
	type MealSlot,
	type SlotTimeLimit
} from './plan';

const DEFAULT_DAYS = 3;
const DEFAULT_PEOPLE = 2;

export function emptyPlan(startDate: string): MealPlan {
	return {
		startDate,
		days: DEFAULT_DAYS,
		people: DEFAULT_PEOPLE,
		mealTypes: ['oběd', 'večeře'],
		peopleOverrides: [],
		notCooking: [],
		timeLimits: [],
		timeLimitOverrides: [],
		cookings: []
	};
}

export function addCooking(plan: MealPlan, recipe: string, slot: MealSlot): Cooking {
	const cooking: Cooking = {
		id: nextId(plan.cookings),
		recipe,
		feeds: [slot],
		chosenAlternatives: {},
		optionalOn: [],
		proposed: false
	};
	plan.cookings.push(cooking);
	// Given back as the plan holds it. In the app the plan is watched for changes, and a change made
	// to the object that was pushed in, and not to the one the plan gives back, would go unseen.
	return plan.cookings[plan.cookings.length - 1];
}

/** Points every cooking of one recipe at the title the recipe has now. */
export function renameRecipe(plan: MealPlan, from: string, to: string): void {
	for (const cooking of plan.cookings) {
		if (cooking.recipe === from) {
			cooking.recipe = to;
		}
	}
}

export function removeCooking(plan: MealPlan, id: string): void {
	plan.cookings = plan.cookings.filter((cooking) => cooking.id !== id);
}

/** Takes out the cookings the app proposed and keeps those the household added. */
export function removeProposed(plan: MealPlan): void {
	plan.cookings = plan.cookings.filter((cooking) => !cooking.proposed);
}

/** Lets a slot eat the rest of a cooking, or stops it. The slot the cooking is cooked for always stays. */
export function setFeeds(cooking: Cooking, slot: MealSlot, feeds: boolean): void {
	if (sameSlot(cookedFor(cooking), slot)) {
		return;
	}
	const others = cooking.feeds.filter((fed) => !sameSlot(fed, slot));
	cooking.feeds = feeds ? [...others, slot] : others;
}

export function chooseAlternative(cooking: Cooking, defaultName: string, chosenName: string): void {
	if (chosenName === defaultName) {
		delete cooking.chosenAlternatives[defaultName];
	} else {
		cooking.chosenAlternatives[defaultName] = chosenName;
	}
}

export function setOptional(cooking: Cooking, name: string, on: boolean): void {
	const others = cooking.optionalOn.filter((each) => each !== name);
	cooking.optionalOn = on ? [...others, name] : others;
}

/** Marks a slot as not cooking, or unmarks it. Marking removes what was cooked for the slot and what it ate the rest of. */
export function setNotCooking(plan: MealPlan, slot: MealSlot, notCooking: boolean): void {
	const others = plan.notCooking.filter((entry) => !sameSlot(entry.slot, slot));
	if (!notCooking) {
		plan.notCooking = others;
		return;
	}
	plan.notCooking = [...others, { slot, note: '' }];
	plan.cookings = plan.cookings.filter((cooking) => !sameSlot(cookedFor(cooking), slot));
	for (const cooking of plan.cookings) {
		setFeeds(cooking, slot, false);
	}
}

export function setNote(plan: MealPlan, slot: MealSlot, note: string): void {
	const entry = plan.notCooking.find((each) => sameSlot(each.slot, slot));
	if (entry === undefined) {
		throw new Error('only a slot marked as not cooking has a note');
	}
	entry.note = note;
}

export function setPeopleIn(plan: MealPlan, slot: MealSlot, people: number): void {
	const others = plan.peopleOverrides.filter((entry) => !sameSlot(entry.slot, slot));
	plan.peopleOverrides = [...others, { slot, people: wholeWithin(people, 1, MAX_PEOPLE) }];
}

/** Sets the most minutes of cooking for every meal slot of that type, or lifts the limit when given undefined. */
export function setTimeLimit(
	plan: MealPlan,
	mealType: MealType,
	minutes: number | undefined
): void {
	const others = plan.timeLimits.filter((limit) => limit.mealType !== mealType);
	plan.timeLimits = minutes === undefined ? others : [...others, { mealType, minutes }];
}

/** Gives one slot a limit of its own, or lets it follow its meal type's again when given undefined. */
export function setTimeLimitIn(
	plan: MealPlan,
	slot: MealSlot,
	limit: SlotTimeLimit | undefined
): void {
	const others = plan.timeLimitOverrides.filter((entry) => !sameSlot(entry.slot, slot));
	plan.timeLimitOverrides = limit === undefined ? others : [...others, { slot, limit }];
}

export function setPeople(plan: MealPlan, people: number): void {
	plan.people = wholeWithin(people, 1, MAX_PEOPLE);
}

export function setDays(plan: MealPlan, days: number): void {
	plan.days = wholeWithin(days, 1, MAX_DAYS);
	dropWhatFellOut(plan);
}

export function setMealType(plan: MealPlan, mealType: MealType, covered: boolean): void {
	const others = plan.mealTypes.filter((each) => each !== mealType);
	plan.mealTypes = covered ? [...others, mealType] : others;
	dropWhatFellOut(plan);
}

/** Says whether a plan of that many days and those meal types would lose a cooking the plan has now. */
export function wouldLoseCookings(plan: MealPlan, days: number, mealTypes: MealType[]): boolean {
	return plan.cookings.some((cooking) =>
		cooking.feeds.some((slot) => slot.day >= days || !mealTypes.includes(slot.mealType))
	);
}

/** Removes what belongs to slots the plan no longer has. A cooking whose first slot is gone goes with it. */
function dropWhatFellOut(plan: MealPlan): void {
	plan.cookings = plan.cookings.filter((cooking) => coversSlot(plan, cookedFor(cooking)));
	for (const cooking of plan.cookings) {
		cooking.feeds = cooking.feeds.filter((slot) => coversSlot(plan, slot));
	}
	plan.peopleOverrides = plan.peopleOverrides.filter((entry) => coversSlot(plan, entry.slot));
	plan.notCooking = plan.notCooking.filter((entry) => coversSlot(plan, entry.slot));
	plan.timeLimitOverrides = plan.timeLimitOverrides.filter((entry) =>
		coversSlot(plan, entry.slot)
	);
}

function wholeWithin(value: number, lowest: number, highest: number): number {
	const whole = Number.isFinite(value) ? Math.round(value) : lowest;
	return Math.min(highest, Math.max(lowest, whole));
}
