import { describe, expect, it } from 'vitest';
import {
	addCooking,
	chooseAlternative,
	emptyPlan,
	removeCooking,
	removeProposed,
	renameRecipe,
	setDays,
	setFeeds,
	setMealType,
	setNotCooking,
	setNote,
	setOptional,
	setPeople,
	setPeopleIn,
	setTimeLimit,
	setTimeLimitIn,
	wouldLoseCookings
} from './edit';
import type { MealSlot } from './plan';

const LUNCH: MealSlot = { day: 0, mealType: 'oběd' };
const DINNER: MealSlot = { day: 0, mealType: 'večeře' };
const LAST_LUNCH: MealSlot = { day: 2, mealType: 'oběd' };

describe('emptyPlan', () => {
	it('starts on the given date with three days of lunches and dinners for two', () => {
		expect(emptyPlan('2026-12-21')).toEqual({
			startDate: '2026-12-21',
			days: 3,
			people: 2,
			mealTypes: ['oběd', 'večeře'],
			peopleOverrides: [],
			notCooking: [],
			timeLimits: [],
			timeLimitOverrides: [],
			cookings: []
		});
	});
});

describe('cookings', () => {
	it('adds a cooking for a slot with an id no other cooking has, also after one was removed', () => {
		const plan = emptyPlan('2026-12-21');
		const first = addCooking(plan, 'Kari', LUNCH);
		addCooking(plan, 'Rýže', LUNCH);
		removeCooking(plan, first.id);
		addCooking(plan, 'Polévka', DINNER);

		expect(plan.cookings.map((cooking) => cooking.recipe)).toEqual(['Rýže', 'Polévka']);
		expect(new Set(plan.cookings.map((cooking) => cooking.id)).size).toBe(2);
	});

	it('lets a slot eat the rest of a cooking and stop again, but never the slot it is cooked for', () => {
		const curry = addCooking(emptyPlan('2026-12-21'), 'Kari', LUNCH);
		setFeeds(curry, DINNER, true);
		expect(curry.feeds).toEqual([LUNCH, DINNER]);

		setFeeds(curry, DINNER, false);
		setFeeds(curry, LUNCH, false);
		expect(curry.feeds).toEqual([LUNCH]);
	});

	it('remembers a picked alternative and forgets it when the default is picked again', () => {
		const cooking = addCooking(emptyPlan('2026-12-21'), 'Kari', LUNCH);
		chooseAlternative(cooking, 'rýže', 'kuskus');
		expect(cooking.chosenAlternatives).toEqual({ rýže: 'kuskus' });

		chooseAlternative(cooking, 'rýže', 'rýže');
		expect(cooking.chosenAlternatives).toEqual({});
	});

	it('switches an optional ingredient on and off', () => {
		const cooking = addCooking(emptyPlan('2026-12-21'), 'Lívance', LUNCH);
		setOptional(cooking, 'máslo', true);
		setOptional(cooking, 'máslo', true);
		expect(cooking.optionalOn).toEqual(['máslo']);

		setOptional(cooking, 'máslo', false);
		expect(cooking.optionalOn).toEqual([]);
	});
});

describe('not cooking', () => {
	it('marks a slot as not cooking with a note and unmarks it', () => {
		const plan = emptyPlan('2026-12-21');
		setNotCooking(plan, LUNCH, true);
		setNote(plan, LUNCH, 'restaurace');
		expect(plan.notCooking).toEqual([{ slot: LUNCH, note: 'restaurace' }]);

		setNotCooking(plan, LUNCH, false);
		expect(plan.notCooking).toEqual([]);
	});

	it('removes what was cooked for a slot when the slot is marked as not cooking', () => {
		const plan = emptyPlan('2026-12-21');
		const curry = addCooking(plan, 'Kari', LUNCH);
		setFeeds(curry, DINNER, true);
		addCooking(plan, 'Polévka', DINNER);

		setNotCooking(plan, LUNCH, true);

		expect(plan.cookings.map((cooking) => cooking.recipe)).toEqual(['Polévka']);
	});

	it('stops a slot marked as not cooking from eating the rest of a cooking', () => {
		const plan = emptyPlan('2026-12-21');
		const curry = addCooking(plan, 'Kari', LUNCH);
		setFeeds(curry, DINNER, true);

		setNotCooking(plan, DINNER, true);

		expect(curry.feeds).toEqual([LUNCH]);
	});

	it('refuses a note for a slot that is not marked as not cooking', () => {
		expect(() => setNote(emptyPlan('2026-12-21'), LUNCH, 'restaurace')).toThrow();
	});
});

describe('people', () => {
	it('gives a slot its own number of people, kept between 1 and 5', () => {
		const plan = emptyPlan('2026-12-21');
		setPeopleIn(plan, LUNCH, 9);
		expect(plan.peopleOverrides).toEqual([{ slot: LUNCH, people: 5 }]);

		setPeopleIn(plan, LUNCH, 3);
		expect(plan.peopleOverrides).toEqual([{ slot: LUNCH, people: 3 }]);
	});

	it('keeps the own number of a slot when the number of the plan passes through it', () => {
		const plan = emptyPlan('2026-12-21');
		setPeopleIn(plan, LUNCH, 4);
		setPeople(plan, 4);
		setPeople(plan, 5);

		expect(plan.peopleOverrides).toEqual([{ slot: LUNCH, people: 4 }]);
	});

	it('keeps the number of people between 1 and 5, and takes nothing typed as 1', () => {
		const plan = emptyPlan('2026-12-21');
		setPeople(plan, 8);
		expect(plan.people).toBe(5);

		setPeople(plan, Number.NaN);
		expect(plan.people).toBe(1);
	});
});

describe('days and meal types', () => {
	it('keeps the number of days between 1 and 7', () => {
		const plan = emptyPlan('2026-12-21');
		setDays(plan, 12);
		expect(plan.days).toBe(7);

		setDays(plan, 0);
		expect(plan.days).toBe(1);
	});

	it('removes what belongs to days the plan no longer has', () => {
		const plan = emptyPlan('2026-12-21');
		const curry = addCooking(plan, 'Kari', LUNCH);
		setFeeds(curry, LAST_LUNCH, true);
		addCooking(plan, 'Polévka', LAST_LUNCH);
		setPeopleIn(plan, LAST_LUNCH, 4);
		setNotCooking(plan, { day: 2, mealType: 'večeře' }, true);

		setDays(plan, 2);

		expect(plan.cookings).toMatchObject([{ recipe: 'Kari', feeds: [LUNCH] }]);
		expect(plan.notCooking).toEqual([]);
		expect(plan.peopleOverrides).toEqual([]);
	});

	it('removes the cookings of a meal type the plan stops covering', () => {
		const plan = emptyPlan('2026-12-21');
		addCooking(plan, 'Kari', LUNCH);
		addCooking(plan, 'Polévka', DINNER);

		setMealType(plan, 'večeře', false);

		expect(plan.cookings.map((cooking) => cooking.recipe)).toEqual(['Kari']);
	});

	it('says beforehand whether fewer days or meal types would lose a cooking', () => {
		const plan = emptyPlan('2026-12-21');
		addCooking(plan, 'Kari', LAST_LUNCH);

		expect(wouldLoseCookings(plan, 3, ['oběd', 'večeře'])).toBe(false);
		expect(wouldLoseCookings(plan, 2, ['oběd', 'večeře'])).toBe(true);
		expect(wouldLoseCookings(plan, 3, ['večeře'])).toBe(true);
	});
});

describe('renameRecipe', () => {
	it('renames the recipe in its cookings and leaves the other cookings alone', () => {
		const plan = emptyPlan('2026-12-21');
		addCooking(plan, 'Guláš', LUNCH);
		addCooking(plan, 'Rýže', LUNCH);
		addCooking(plan, 'Guláš', DINNER);

		renameRecipe(plan, 'Guláš', 'Segedín');

		expect(plan.cookings.map((cooking) => cooking.recipe)).toEqual(['Segedín', 'Rýže', 'Segedín']);
	});
});

describe('setTimeLimit', () => {
	it('sets the minutes of a meal type, in place of what it had', () => {
		const plan = emptyPlan('2026-12-21');

		setTimeLimit(plan, 'oběd', 30);
		setTimeLimit(plan, 'oběd', 60);

		expect(plan.timeLimits).toEqual([{ mealType: 'oběd', minutes: 60 }]);
	});

	it('lifts the limit of a meal type when given no minutes', () => {
		const plan = emptyPlan('2026-12-21');
		setTimeLimit(plan, 'oběd', 30);

		setTimeLimit(plan, 'oběd', undefined);

		expect(plan.timeLimits).toEqual([]);
	});
});

describe('setTimeLimitIn', () => {
	it('gives a slot a limit of its own, in place of the one it had', () => {
		const plan = emptyPlan('2026-12-21');

		setTimeLimitIn(plan, LUNCH, 30);
		setTimeLimitIn(plan, LUNCH, 'unlimited');

		expect(plan.timeLimitOverrides).toEqual([{ slot: LUNCH, limit: 'unlimited' }]);
	});

	it('lets the slot follow its meal type again when given no limit', () => {
		const plan = emptyPlan('2026-12-21');
		setTimeLimitIn(plan, LUNCH, 0);

		setTimeLimitIn(plan, LUNCH, undefined);

		expect(plan.timeLimitOverrides).toEqual([]);
	});

	it('is dropped with its slot when the plan gets shorter', () => {
		const plan = emptyPlan('2026-12-21');
		setTimeLimitIn(plan, LUNCH, 30);
		setTimeLimitIn(plan, { day: 2, mealType: 'oběd' }, 60);

		setDays(plan, 2);

		expect(plan.timeLimitOverrides).toEqual([{ slot: LUNCH, limit: 30 }]);
	});
});

describe('removeProposed', () => {
	it('takes out what was proposed and keeps what the household added', () => {
		const plan = emptyPlan('2026-12-21');
		addCooking(plan, 'Pečeně', LUNCH);
		addCooking(plan, 'Rychlovka', DINNER).proposed = true;

		removeProposed(plan);

		expect(plan.cookings.map((cooking) => cooking.recipe)).toEqual(['Pečeně']);
	});
});
