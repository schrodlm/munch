import type { Conflict } from '../allergens/allergens';
import { SIDE_ROLE, type Recipe } from '../recipe/recipe';
import { addCooking, removeProposed, setFeeds } from './edit';
import {
	cookedFor,
	cookingsIn,
	coversSlot,
	DEFAULT_KEEPS_FOR_DAYS,
	hasTimeToCook,
	isNotCooking,
	sameSlot,
	slotsOf,
	timeLimitIn,
	type Cooking,
	type MealPlan,
	type MealSlot
} from './plan';

// A number from 0 up to, and not including, 1, as Math.random gives.
type Random = () => number;

/**
 * Gives every slot without a main recipe one that suits it, and gives back the slots it found nothing for.
 * A recipe with a conflict, which is one the household should not cook for its allergens, is never proposed.
 * A slot that is not cooked for eats the rest of what was cooked for the same meal type before it, if that keeps long enough.
 */
export function proposeCookings(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	conflicts: Map<string, Conflict>,
	random: Random
): MealSlot[] {
	const unfilled: MealSlot[] = [];
	for (const slot of slotsOf(plan)) {
		if (!needsMain(plan, recipes, slot)) {
			continue;
		}
		const filled = hasTimeToCook(plan, slot)
			? cookSomething(plan, recipes, conflicts, slot, random)
			: eatWhatWasCooked(plan, recipes, conflicts, slot);
		if (!filled) {
			unfilled.push(slot);
		}
	}
	return unfilled;
}

/** Replaces what was proposed before by a new proposal. What the household added stays. */
export function proposeAgain(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	conflicts: Map<string, Conflict>,
	random: Random
): MealSlot[] {
	removeProposed(plan);
	return proposeCookings(plan, recipes, conflicts, random);
}

export function hasProposed(plan: MealPlan): boolean {
	return plan.cookings.some((cooking) => cooking.proposed);
}

/** Those of the slots that the plan still has and that still need a main recipe. */
export function stillWithoutMain(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	slots: MealSlot[]
): MealSlot[] {
	return slots.filter((slot) => coversSlot(plan, slot) && needsMain(plan, recipes, slot));
}

/** A slot needs a main recipe unless it is marked as not cooking or already has one. A side alone does not fill it. */
function needsMain(plan: MealPlan, recipes: Map<string, Recipe>, slot: MealSlot): boolean {
	if (isNotCooking(plan, slot)) {
		return false;
	}
	return !cookingsIn(plan, slot).some((cooking) => !isSide(recipes, cooking));
}

// A cooking whose recipe is gone counts as a main one: the household put it there as its meal.
function isSide(recipes: Map<string, Recipe>, cooking: Cooking): boolean {
	return recipes.get(cooking.recipe)?.role === SIDE_ROLE;
}

function cookSomething(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	conflicts: Map<string, Conflict>,
	slot: MealSlot,
	random: Random
): boolean {
	const fitting = recipesFitting(plan, recipes, conflicts, slot);
	if (fitting.length === 0) {
		return false;
	}
	// The slots of this meal type that are not cooked for on the days right after will eat this
	// cooking, so the recipes that feed the most of them are the ones picked from.
	const daysToFeed = lastDayToFeed(plan, recipes, slot) - slot.day + 1;
	const daysFed = (recipe: Recipe): number => Math.min(keepsFor(recipe), daysToFeed);
	const most = Math.max(...fitting.map(daysFed));
	const recipe = pickFrom(
		fitting.filter((each) => daysFed(each) === most),
		random
	);
	addCooking(plan, recipe.title, slot).proposed = true;

	// A side is not measured against the time limit: it cooks beside its main recipe.
	const sides: Recipe[] = [];
	for (const title of recipe.sides) {
		const side = recipes.get(title);
		if (side !== undefined && !conflicts.has(title)) {
			sides.push(side);
		}
	}
	const hasSide = cookingsIn(plan, slot).some((cooking) => isSide(recipes, cooking));
	if (recipe.needsSide && !hasSide && sides.length > 0) {
		addCooking(plan, pickFrom(sides, random).title, slot).proposed = true;
	}
	return true;
}

/**
 * Lets the slot eat the rest of the latest earlier cooking of the same meal type, with the sides cooked
 * beside it. Says whether the main recipe keeps until then; a side that does not keep is left out.
 */
function eatWhatWasCooked(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	conflicts: Map<string, Conflict>,
	slot: MealSlot
): boolean {
	const source = latestCookedBefore(plan, recipes, slot);
	if (source === undefined) {
		return false;
	}
	const stillGood = plan.cookings.filter((cooking) => {
		const recipe = recipes.get(cooking.recipe);
		return (
			sameSlot(cookedFor(cooking), source) &&
			recipe !== undefined &&
			!conflicts.has(cooking.recipe) &&
			keepsUntil(recipe, source.day, slot.day)
		);
	});
	if (stillGood.every((cooking) => isSide(recipes, cooking))) {
		return false;
	}
	for (const cooking of stillGood) {
		setFeeds(cooking, slot, true);
	}
	return true;
}

/** The nearest earlier slot of the same meal type that a main recipe is cooked for. */
function latestCookedBefore(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	slot: MealSlot
): MealSlot | undefined {
	for (let day = slot.day - 1; day >= 0; day -= 1) {
		const earlier: MealSlot = { day, mealType: slot.mealType };
		const cooksMain = plan.cookings.some(
			(cooking) => sameSlot(cookedFor(cooking), earlier) && !isSide(recipes, cooking)
		);
		if (cooksMain) {
			return earlier;
		}
	}
	return undefined;
}

/** The last day whose slot of this meal type would eat what the given slot cooks: it needs food and is not cooked for. */
function lastDayToFeed(plan: MealPlan, recipes: Map<string, Recipe>, slot: MealSlot): number {
	let lastDay = slot.day;
	for (let day = slot.day + 1; day < plan.days; day += 1) {
		const later: MealSlot = { day, mealType: slot.mealType };
		if (!needsMain(plan, recipes, later)) {
			continue;
		}
		if (hasTimeToCook(plan, later)) {
			break;
		}
		lastDay = day;
	}
	return lastDay;
}

function recipesFitting(
	plan: MealPlan,
	recipes: Map<string, Recipe>,
	conflicts: Map<string, Conflict>,
	slot: MealSlot
): Recipe[] {
	const limit = timeLimitIn(plan, slot);
	const planned = new Set(plan.cookings.map((cooking) => cooking.recipe));
	return Array.from(recipes.values()).filter(
		(recipe) =>
			recipe.role !== SIDE_ROLE &&
			recipe.mealTypes.includes(slot.mealType) &&
			!planned.has(recipe.title) &&
			!conflicts.has(recipe.title) &&
			fitsInto(recipe, limit)
	);
}

/** A recipe that does not say how long it takes fits only a slot without a limit. */
function fitsInto(recipe: Recipe, limit: number | undefined): boolean {
	if (limit === undefined) {
		return true;
	}
	return recipe.timeMinutes !== undefined && recipe.timeMinutes <= limit;
}

/** Says whether what is cooked on one day is still good on a later one. */
function keepsUntil(recipe: Recipe, cookedOn: number, eatenOn: number): boolean {
	return eatenOn - cookedOn < keepsFor(recipe);
}

/** The number of days the recipe is good on, the day it is cooked included. */
function keepsFor(recipe: Recipe): number {
	return recipe.keepsForDays ?? DEFAULT_KEEPS_FOR_DAYS;
}

function pickFrom(recipes: Recipe[], random: Random): Recipe {
	return recipes[Math.floor(random() * recipes.length)];
}
