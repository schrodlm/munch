import { allergenNamed, type Allergen } from '../catalogue/catalogue';
import type { SavedRecipe } from '../household/library';
import {
	MAX_DAYS,
	MAX_PEOPLE,
	type Cooking,
	type MealPlan,
	type MealSlot,
	type NotCooking,
	type PeopleOverride,
	type TimeLimit,
	type TimeLimitOverride
} from '../plan/plan';
import { MEAL_TYPES, type MealType } from '../recipe/recipe';
import { isRecord } from '../record';
import type { Tick } from '../shopping/list';

// Raised whenever the saved shape changes; what an older version saved is then dropped, not misread.
const VERSION = 2;
const RECIPES_VERSION = 1;
const ALLERGENS_VERSION = 1;
const MINUTES_IN_A_DAY = 1440;
const WHOLE_NUMBER = /^\d+$/;

// A line the household added to the shopping list by hand.
export type ExtraItem = {
	id: string;
	text: string;
	ticked: boolean;
};

export type Saved = {
	plan: MealPlan;
	ticks: Tick[];
	extras: ExtraItem[];
};

export function writeSaved(saved: Saved): string {
	return JSON.stringify({
		version: VERSION,
		plan: saved.plan,
		ticks: saved.ticks,
		extras: saved.extras
	});
}

/** Reads what writeSaved wrote. Gives undefined for anything else, as the browser's storage can hold whatever an older version or another page left there. */
export function readSaved(text: string | null): Saved | undefined {
	if (text === null) {
		return undefined;
	}
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return undefined;
	}
	if (!isRecord(value) || value.version !== VERSION) {
		return undefined;
	}
	if (!isMealPlan(value.plan) || !isListOf(value.ticks, isTick) || !isListOf(value.extras, isExtraItem)) {
		return undefined;
	}
	if (!hasUniqueIds(value.plan.cookings) || !hasUniqueIds(value.extras)) {
		return undefined;
	}
	return { plan: value.plan, ticks: value.ticks, extras: value.extras };
}

export function writeSavedRecipes(recipes: SavedRecipe[]): string {
	return JSON.stringify({ version: RECIPES_VERSION, recipes });
}

export function writeAvoidedAllergens(allergens: Allergen[]): string {
	return JSON.stringify({ version: ALLERGENS_VERSION, allergens });
}

/** Reads what writeAvoidedAllergens wrote, and gives no allergens for text of another shape. */
export function readAvoidedAllergens(text: string | null): Allergen[] {
	if (text === null) {
		return [];
	}
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return [];
	}
	if (!isRecord(value) || value.version !== ALLERGENS_VERSION) {
		return [];
	}
	if (!Array.isArray(value.allergens)) {
		return [];
	}
	// A name this version does not know is left out and the rest is kept: losing the whole choice
	// would let the app propose what the household must not eat.
	const allergens: Allergen[] = [];
	for (const written of value.allergens) {
		const allergen = allergenNamed(written);
		if (allergen !== undefined) {
			allergens.push(allergen);
		}
	}
	return allergens;
}

/** Reads what writeSavedRecipes wrote, and gives no recipes for anything else. */
export function readSavedRecipes(text: string | null): SavedRecipe[] {
	if (text === null) {
		return [];
	}
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return [];
	}
	if (!isRecord(value) || value.version !== RECIPES_VERSION) {
		return [];
	}
	if (!isListOf(value.recipes, isSavedRecipe) || !hasUniqueIds(value.recipes)) {
		return [];
	}
	return value.recipes;
}

function isSavedRecipe(value: unknown): value is SavedRecipe {
	return isRecord(value) && isId(value.id) && typeof value.text === 'string';
}

function isMealPlan(value: unknown): value is MealPlan {
	return (
		isRecord(value) &&
		typeof value.startDate === 'string' &&
		isWholeBetween(value.days, 1, MAX_DAYS) &&
		isWholeBetween(value.people, 1, MAX_PEOPLE) &&
		isListOf(value.mealTypes, isMealType) &&
		isListOf(value.peopleOverrides, isPeopleOverride) &&
		isListOf(value.notCooking, isNotCookingEntry) &&
		isListOf(value.timeLimits, isTimeLimit) &&
		isListOf(value.timeLimitOverrides, isTimeLimitOverride) &&
		isListOf(value.cookings, isCooking)
	);
}

function isCooking(value: unknown): value is Cooking {
	return (
		isRecord(value) &&
		isId(value.id) &&
		typeof value.recipe === 'string' &&
		isListOf(value.feeds, isSlot) &&
		value.feeds.length > 0 &&
		isRecord(value.chosenAlternatives) &&
		isListOf(Object.values(value.chosenAlternatives), isText) &&
		isListOf(value.optionalOn, isText) &&
		typeof value.proposed === 'boolean'
	);
}

function isPeopleOverride(value: unknown): value is PeopleOverride {
	return isRecord(value) && isSlot(value.slot) && isWholeBetween(value.people, 1, MAX_PEOPLE);
}

function isTimeLimit(value: unknown): value is TimeLimit {
	return (
		isRecord(value) &&
		isMealType(value.mealType) &&
		isWholeBetween(value.minutes, 0, MINUTES_IN_A_DAY)
	);
}

function isTimeLimitOverride(value: unknown): value is TimeLimitOverride {
	return (
		isRecord(value) &&
		isSlot(value.slot) &&
		(value.limit === 'unlimited' || isWholeBetween(value.limit, 0, MINUTES_IN_A_DAY))
	);
}

function isNotCookingEntry(value: unknown): value is NotCooking {
	return isRecord(value) && isSlot(value.slot) && typeof value.note === 'string';
}

function isSlot(value: unknown): value is MealSlot {
	return isRecord(value) && isWholeBetween(value.day, 0, MAX_DAYS - 1) && isMealType(value.mealType);
}

function isTick(value: unknown): value is Tick {
	return (
		isRecord(value) &&
		typeof value.name === 'string' &&
		(value.amount === undefined || typeof value.amount === 'number')
	);
}

function isExtraItem(value: unknown): value is ExtraItem {
	return (
		isRecord(value) &&
		isId(value.id) &&
		typeof value.text === 'string' &&
		typeof value.ticked === 'boolean'
	);
}

// Ids are whole numbers written as text, because the next id is one more than the highest.
function isId(value: unknown): boolean {
	return typeof value === 'string' && WHOLE_NUMBER.test(value);
}

function hasUniqueIds(items: { id: string }[]): boolean {
	const ids = items.map((item) => item.id);
	return new Set(ids).size === ids.length;
}

function isMealType(value: unknown): value is MealType {
	// includes would need the value to already have the type MealType, which is what is being checked.
	return MEAL_TYPES.some((mealType) => mealType === value);
}

function isText(value: unknown): value is string {
	return typeof value === 'string';
}

function isListOf<Item>(value: unknown, isItem: (item: unknown) => item is Item): value is Item[] {
	return Array.isArray(value) && value.every(isItem);
}

function isWholeBetween(value: unknown, lowest: number, highest: number): boolean {
	return typeof value === 'number' && Number.isInteger(value) && value >= lowest && value <= highest;
}
