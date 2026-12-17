import { describe, expect, it } from 'vitest';
import type { Conflict } from '../allergens/allergens';
import { parseRecipe } from '../recipe/parse';
import type { Recipe } from '../recipe/recipe';
import { addCooking, emptyPlan, setDays, setMealType, setNotCooking, setTimeLimit, setTimeLimitIn } from './edit';
import type { MealPlan, MealSlot } from './plan';
import { hasProposed, proposeAgain, proposeCookings, stillWithoutMain } from './propose';

const NO_CONFLICTS = new Map<string, Conflict>();
const first = (): number => 0;
const last = (): number => 0.999;

function recipe(title: string, header: string): Recipe {
	const result = parseRecipe(`---\ntitle: ${title}\nservings: 2\n${header}\n---\n\nVařte.\n`);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems));
	}
	return result.recipe;
}

function recipesOf(...recipes: Recipe[]): Map<string, Recipe> {
	return new Map(recipes.map((each) => [each.title, each]));
}

const QUICK = recipe('Rychlovka', 'role: kompletní jídlo\nmeal types: [oběd]\ntime: 20 min');
const SLOW = recipe('Pečeně', 'role: kompletní jídlo\nmeal types: [oběd]\ntime: 90 min');
const UNTIMED = recipe('Bez času', 'role: kompletní jídlo\nmeal types: [oběd]');
const DINNER = recipe('Večeře', 'role: kompletní jídlo\nmeal types: [večeře]\ntime: 20 min');
const KEEPS_ONE_DAY = recipe('Salát', 'role: kompletní jídlo\nmeal types: [oběd]\nkeeps for: 1 den');
const RICE = recipe('Rýže', 'role: příloha');
const CURRY = recipe(
	'Kari',
	'role: hlavní jídlo\nmeal types: [oběd]\nsides: ["[[Rýže]]"]\nneeds side: true'
);

/** A plan of lunches only, of that many days. */
function lunches(days: number): MealPlan {
	const plan = emptyPlan('2026-12-21');
	setMealType(plan, 'večeře', false);
	setDays(plan, days);
	return plan;
}

function lunch(day: number): MealSlot {
	return { day, mealType: 'oběd' };
}

function placed(plan: MealPlan): string[] {
	return plan.cookings.map(
		(cooking) => `${cooking.recipe} ${cooking.feeds.map((slot) => slot.day).join('+')}`
	);
}

describe('proposeCookings', () => {
	it('fills each empty slot with a recipe written for its meal type and marks it as proposed', () => {
		const plan = emptyPlan('2026-12-21');
		setDays(plan, 1);

		const unfilled = proposeCookings(plan, recipesOf(QUICK, DINNER), NO_CONFLICTS, first);

		expect(unfilled).toEqual([]);
		expect(plan.cookings).toMatchObject([
			{ recipe: 'Rychlovka', feeds: [{ day: 0, mealType: 'oběd' }], proposed: true },
			{ recipe: 'Večeře', feeds: [{ day: 0, mealType: 'večeře' }], proposed: true }
		]);
	});

	it('picks among the suitable recipes by the random number', () => {
		const plan = lunches(1);

		proposeCookings(plan, recipesOf(QUICK, SLOW, UNTIMED), NO_CONFLICTS, last);

		expect(placed(plan)).toEqual(['Bez času 0']);
	});

	it('gives back the slots it has no recipe left for', () => {
		const plan = lunches(2);

		expect(proposeCookings(plan, recipesOf(QUICK), NO_CONFLICTS, first)).toEqual([lunch(1)]);
		expect(placed(plan)).toEqual(['Rychlovka 0']);
	});

	it('leaves alone a slot the household filled and a slot marked as not cooking', () => {
		const plan = lunches(3);
		addCooking(plan, 'Pečeně', lunch(0));
		setNotCooking(plan, lunch(1), true);

		proposeCookings(plan, recipesOf(QUICK, SLOW), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Pečeně 0', 'Rychlovka 2']);
	});

	it('does not propose a recipe the household already put into the plan', () => {
		const plan = lunches(2);
		addCooking(plan, 'Rychlovka', lunch(0));

		expect(proposeCookings(plan, recipesOf(QUICK), NO_CONFLICTS, first)).toEqual([lunch(1)]);
	});

	it('never proposes a side by itself', () => {
		const plan = lunches(1);

		expect(proposeCookings(plan, recipesOf(RICE), NO_CONFLICTS, first)).toEqual([lunch(0)]);
	});

	it('adds a side to a recipe that needs one', () => {
		const plan = lunches(1);

		proposeCookings(plan, recipesOf(CURRY, RICE), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Kari 0', 'Rýže 0']);
		expect(plan.cookings[1].proposed).toBe(true);
	});
});

describe('a recipe with a conflict', () => {
	const conflicts = new Map<string, Conflict>([
		['Rychlovka', { allergens: ['mléko'], unknown: [] }],
		['Rýže', { allergens: [], unknown: ['divoká rýže'] }]
	]);

	it('is never proposed', () => {
		const plan = lunches(2);

		const unfilled = proposeCookings(plan, recipesOf(QUICK, SLOW), conflicts, first);

		expect(placed(plan)).toEqual(['Pečeně 0']);
		expect(unfilled).toEqual([lunch(1)]);
	});

	it('is not spread to a later slot as a leftover', () => {
		const plan = lunches(2);
		addCooking(plan, 'Rychlovka', lunch(0));
		setTimeLimitIn(plan, lunch(1), 0);

		const unfilled = proposeCookings(plan, recipesOf(QUICK), conflicts, first);

		expect(placed(plan)).toEqual(['Rychlovka 0']);
		expect(unfilled).toEqual([lunch(1)]);
	});

	it('is not added as a side either', () => {
		const plan = lunches(1);

		proposeCookings(plan, recipesOf(CURRY, RICE), conflicts, first);

		expect(placed(plan)).toEqual(['Kari 0']);
	});
});

describe('a slot with a time limit', () => {
	it('gets only a recipe that takes no longer than the limit', () => {
		const plan = lunches(1);
		setTimeLimitIn(plan, lunch(0), 30);

		proposeCookings(plan, recipesOf(SLOW, UNTIMED, QUICK), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Rychlovka 0']);
	});

	it('follows the limit of its meal type, each meal by itself', () => {
		const plan = emptyPlan('2026-12-21');
		setDays(plan, 1);
		setTimeLimit(plan, 'oběd', 30);
		setTimeLimit(plan, 'večeře', 30);
		const slowDinner = recipe('Svíčková', 'role: kompletní jídlo\nmeal types: [večeře]\ntime: 90 min');

		const unfilled = proposeCookings(plan, recipesOf(SLOW, QUICK, slowDinner, DINNER), NO_CONFLICTS, first);

		expect(unfilled).toEqual([]);
		expect(placed(plan)).toEqual(['Rychlovka 0', 'Večeře 0']);
	});

	it('follows its own limit before the limit of its meal type', () => {
		const plan = lunches(2);
		setTimeLimit(plan, 'oběd', 30);
		setTimeLimitIn(plan, lunch(0), 'unlimited');

		proposeCookings(plan, recipesOf(SLOW, QUICK), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Pečeně 0', 'Rychlovka 1']);
	});

	it('does not count a side against the limit', () => {
		const plan = lunches(1);
		setTimeLimitIn(plan, lunch(0), 30);
		const quickCurry = recipe(
			'Rychlé kari',
			'role: hlavní jídlo\nmeal types: [oběd]\ntime: 30 min\nsides: ["[[Rýže]]"]\nneeds side: true'
		);
		const slowRice = recipe('Rýže', 'role: příloha\ntime: 25 min');

		proposeCookings(plan, recipesOf(quickCurry, slowRice), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Rychlé kari 0', 'Rýže 0']);
	});
});

describe('a slot that already holds something', () => {
	it('gets a main recipe when it holds only a side, and no second side', () => {
		const plan = lunches(1);
		addCooking(plan, 'Rýže', lunch(0));

		const unfilled = proposeCookings(plan, recipesOf(CURRY, RICE), NO_CONFLICTS, first);

		expect(unfilled).toEqual([]);
		expect(placed(plan)).toEqual(['Rýže 0', 'Kari 0']);
	});

	it('is left alone when it holds a recipe that no longer exists', () => {
		const plan = lunches(1);
		addCooking(plan, 'Smazaný recept', lunch(0));

		proposeCookings(plan, recipesOf(QUICK), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Smazaný recept 0']);
	});
});

describe('a slot that is not cooked for', () => {
	it('eats what the day before cooks, together with its side', () => {
		const plan = lunches(2);
		setTimeLimitIn(plan, lunch(1), 0);

		const unfilled = proposeCookings(plan, recipesOf(CURRY, RICE), NO_CONFLICTS, first);

		expect(unfilled).toEqual([]);
		expect(placed(plan)).toEqual(['Kari 0+1', 'Rýže 0+1']);
	});

	it('eats what the household cooks the day before', () => {
		const plan = lunches(2);
		setTimeLimitIn(plan, lunch(1), 0);
		addCooking(plan, 'Pečeně', lunch(0));

		const unfilled = proposeCookings(plan, recipesOf(SLOW), NO_CONFLICTS, first);

		expect(unfilled).toEqual([]);
		expect(placed(plan)).toEqual(['Pečeně 0+1']);
	});

	it('eats the same meal of the day before, not the other meal', () => {
		const plan = emptyPlan('2026-12-21');
		setDays(plan, 2);
		setTimeLimitIn(plan, lunch(1), 0);
		setTimeLimitIn(plan, { day: 1, mealType: 'večeře' }, 0);

		proposeCookings(plan, recipesOf(QUICK, DINNER), NO_CONFLICTS, first);

		expect(plan.cookings).toMatchObject([
			{ recipe: 'Rychlovka', feeds: [lunch(0), lunch(1)] },
			{
				recipe: 'Večeře',
				feeds: [
					{ day: 0, mealType: 'večeře' },
					{ day: 1, mealType: 'večeře' }
				]
			}
		]);
	});

	it('makes the proposal prefer a recipe that keeps until then', () => {
		const plan = lunches(3);
		setTimeLimitIn(plan, lunch(1), 0);
		setTimeLimitIn(plan, lunch(2), 0);

		proposeCookings(plan, recipesOf(KEEPS_ONE_DAY, QUICK), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Rychlovka 0+1+2']);
	});

	it('makes the proposal pick the recipe that keeps the longest when none keeps until the last such slot', () => {
		const plan = lunches(3);
		setTimeLimitIn(plan, lunch(1), 0);
		setTimeLimitIn(plan, lunch(2), 0);
		const keepsTwoDays = recipe('Rizoto', 'role: kompletní jídlo\nmeal types: [oběd]\nkeeps for: 2 dny');

		proposeCookings(plan, recipesOf(KEEPS_ONE_DAY, keepsTwoDays), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Rizoto 0+1']);
	});

	it('makes the proposal pick a recipe that keeps past a slot marked as not cooking', () => {
		const plan = lunches(3);
		setNotCooking(plan, lunch(1), true);
		setTimeLimitIn(plan, lunch(2), 0);

		proposeCookings(plan, recipesOf(KEEPS_ONE_DAY, QUICK), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Rychlovka 0+2']);
	});

	it('is fed only as far as the recipe keeps, and the rest is given back as unfilled', () => {
		const plan = lunches(3);
		setTimeLimitIn(plan, lunch(1), 0);
		setTimeLimitIn(plan, lunch(2), 0);
		const keepsTwoDays = recipe('Rizoto', 'role: kompletní jídlo\nmeal types: [oběd]\nkeeps for: 2 dny');

		const unfilled = proposeCookings(plan, recipesOf(keepsTwoDays), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Rizoto 0+1']);
		expect(unfilled).toEqual([lunch(2)]);
	});

	it('does not eat a side whose main recipe no longer keeps', () => {
		const plan = lunches(2);
		setTimeLimitIn(plan, lunch(1), 0);
		const shortCurry = recipe(
			'Kari',
			'role: hlavní jídlo\nmeal types: [oběd]\nkeeps for: 1 den\nsides: ["[[Rýže]]"]\nneeds side: true'
		);

		const unfilled = proposeCookings(plan, recipesOf(shortCurry, RICE), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Kari 0', 'Rýže 0']);
		expect(unfilled).toEqual([lunch(1)]);
	});

	it('eats the main recipe without a side that does not keep', () => {
		const plan = lunches(2);
		setTimeLimitIn(plan, lunch(1), 0);
		const shortRice = recipe('Rýže', 'role: příloha\nkeeps for: 1 den');

		proposeCookings(plan, recipesOf(CURRY, shortRice), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Kari 0+1', 'Rýže 0']);
	});

	it('is fed past a slot marked as not cooking', () => {
		const plan = lunches(3);
		setTimeLimitIn(plan, lunch(1), 0);
		setTimeLimitIn(plan, lunch(2), 0);
		setNotCooking(plan, lunch(1), true);

		const unfilled = proposeCookings(plan, recipesOf(QUICK), NO_CONFLICTS, first);

		expect(unfilled).toEqual([]);
		expect(placed(plan)).toEqual(['Rychlovka 0+2']);
	});

	it('stays empty when nothing was cooked before it', () => {
		const plan = lunches(2);
		setTimeLimitIn(plan, lunch(0), 0);

		const unfilled = proposeCookings(plan, recipesOf(QUICK, SLOW), NO_CONFLICTS, first);

		expect(unfilled).toEqual([lunch(0)]);
		expect(placed(plan)).toEqual(['Rychlovka 1']);
	});

	it('keeps what the household put there itself', () => {
		const plan = lunches(2);
		setTimeLimitIn(plan, lunch(1), 0);
		addCooking(plan, 'Pečeně', lunch(1));

		proposeCookings(plan, recipesOf(QUICK, SLOW), NO_CONFLICTS, first);

		expect(placed(plan)).toEqual(['Pečeně 1', 'Rychlovka 0']);
	});
});

describe('proposeAgain', () => {
	it('replaces what was proposed and keeps what the household added', () => {
		const plan = lunches(2);
		addCooking(plan, 'Pečeně', lunch(0));
		proposeCookings(plan, recipesOf(QUICK, UNTIMED, SLOW), NO_CONFLICTS, first);

		proposeAgain(plan, recipesOf(QUICK, UNTIMED, SLOW), NO_CONFLICTS, last);

		expect(placed(plan)).toEqual(['Pečeně 0', 'Bez času 1']);
	});
});

describe('hasProposed', () => {
	it('is true once a proposal added a cooking', () => {
		const plan = lunches(1);
		addCooking(plan, 'Pečeně', lunch(0));

		expect(hasProposed(plan)).toBe(false);

		setDays(plan, 2);
		proposeCookings(plan, recipesOf(QUICK), NO_CONFLICTS, first);

		expect(hasProposed(plan)).toBe(true);
	});
});

describe('stillWithoutMain', () => {
	it('keeps the slots that need a main recipe and drops those filled, marked as not cooking or gone from the plan', () => {
		const plan = lunches(5);
		addCooking(plan, 'Pečeně', lunch(1));
		setNotCooking(plan, lunch(2), true);
		addCooking(plan, 'Rýže', lunch(3));

		const slots = [lunch(0), lunch(1), lunch(2), lunch(3), lunch(6)];

		expect(stillWithoutMain(plan, recipesOf(SLOW, RICE), slots)).toEqual([lunch(0), lunch(3)]);
	});
});
