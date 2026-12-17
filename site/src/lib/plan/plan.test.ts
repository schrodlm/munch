import { describe, expect, it } from 'vitest';
import { addCooking, emptyPlan, setFeeds, setNotCooking } from './edit';
import {
	cookingsIn,
	coveredMealTypes,
	coversSlot,
	feedsSlot,
	notCookingNote,
	slotsForLeftovers,
	slotsOf,
	timeLimitIn,
	hasTimeToCook,
	isNotCooking,
	peopleIn,
	servingsOf,
	type Cooking,
	type MealPlan,
	type MealSlot
} from './plan';

const MONDAY_LUNCH: MealSlot = { day: 0, mealType: 'oběd' };
const MONDAY_DINNER: MealSlot = { day: 0, mealType: 'večeře' };
const TUESDAY_LUNCH: MealSlot = { day: 1, mealType: 'oběd' };

function plan(changes: Partial<MealPlan>): MealPlan {
	return {
		startDate: '2026-12-21',
		days: 3,
		people: 2,
		mealTypes: ['oběd', 'večeře'],
		peopleOverrides: [],
		notCooking: [],
		timeLimits: [],
		timeLimitOverrides: [],
		cookings: [],
		...changes
	};
}

function cooking(feeds: MealSlot[]): Cooking {
	return { id: 'a', recipe: 'Kari', feeds, chosenAlternatives: {}, optionalOn: [], proposed: false };
}

describe('peopleIn', () => {
	it('gives the number of people of the plan', () => {
		expect(peopleIn(plan({}), MONDAY_LUNCH)).toBe(2);
	});

	it('gives the own number of a slot that has one', () => {
		const withGuests = plan({ peopleOverrides: [{ slot: MONDAY_LUNCH, people: 5 }] });

		expect(peopleIn(withGuests, MONDAY_LUNCH)).toBe(5);
		expect(peopleIn(withGuests, MONDAY_DINNER)).toBe(2);
		expect(peopleIn(withGuests, TUESDAY_LUNCH)).toBe(2);
	});
});

describe('isNotCooking', () => {
	it('says yes only for a slot marked as not cooking', () => {
		const eatingOut = plan({ notCooking: [{ slot: MONDAY_LUNCH, note: 'restaurace' }] });

		expect(isNotCooking(eatingOut, MONDAY_LUNCH)).toBe(true);
		expect(isNotCooking(eatingOut, MONDAY_DINNER)).toBe(false);
		expect(isNotCooking(eatingOut, TUESDAY_LUNCH)).toBe(false);
	});
});

describe('coversSlot', () => {
	it('says yes only for a day within the plan and a meal type the plan covers', () => {
		expect(coversSlot(plan({}), MONDAY_LUNCH)).toBe(true);
		expect(coversSlot(plan({}), { day: 3, mealType: 'oběd' })).toBe(false);
		expect(coversSlot(plan({}), { day: 0, mealType: 'snídaně' })).toBe(false);
	});
});

describe('servingsOf', () => {
	it('makes one serving for each person in the slot a cooking feeds', () => {
		expect(servingsOf(plan({}), cooking([MONDAY_LUNCH]))).toBe(2);
	});

	it('adds the people of every slot a cooking feeds, each with its own number', () => {
		const withGuests = plan({ peopleOverrides: [{ slot: TUESDAY_LUNCH, people: 4 }] });

		expect(servingsOf(withGuests, cooking([MONDAY_LUNCH, TUESDAY_LUNCH]))).toBe(6);
	});

	it('leaves out a slot the plan does not have', () => {
		expect(servingsOf(plan({ days: 1 }), cooking([MONDAY_LUNCH, TUESDAY_LUNCH]))).toBe(2);
	});

	it('leaves out a slot marked as not cooking', () => {
		const eatingOut = plan({ notCooking: [{ slot: TUESDAY_LUNCH, note: '' }] });

		expect(servingsOf(eatingOut, cooking([MONDAY_LUNCH, TUESDAY_LUNCH]))).toBe(2);
	});
});

describe('slotsOf', () => {
	it('lists the covered meal types of every day in the order of the day, however they were switched on', () => {
		const twoDays = plan({ days: 2, mealTypes: ['večeře', 'snídaně'] });

		expect(coveredMealTypes(twoDays)).toEqual(['snídaně', 'večeře']);
		expect(slotsOf(twoDays)).toEqual([
			{ day: 0, mealType: 'snídaně' },
			{ day: 0, mealType: 'večeře' },
			{ day: 1, mealType: 'snídaně' },
			{ day: 1, mealType: 'večeře' }
		]);
	});
});

describe('cookingsIn', () => {
	it('lists the cookings of a slot, those cooked for it before those it eats the rest of', () => {
		const threeDays = emptyPlan('2026-12-21');
		const curry = addCooking(threeDays, 'Kari', MONDAY_LUNCH);
		addCooking(threeDays, 'Polévka', MONDAY_DINNER);
		setFeeds(curry, MONDAY_DINNER, true);

		expect(cookingsIn(threeDays, MONDAY_DINNER).map((each) => each.recipe)).toEqual(['Polévka', 'Kari']);
		expect(feedsSlot(curry, MONDAY_DINNER)).toBe(true);
		expect(feedsSlot(curry, TUESDAY_LUNCH)).toBe(false);
	});
});

describe('slotsForLeftovers', () => {
	it('offers the later slots within the days the food keeps', () => {
		const threeDays = emptyPlan('2026-12-21');
		const curry = addCooking(threeDays, 'Kari', MONDAY_DINNER);

		expect(slotsForLeftovers(threeDays, curry, 2)).toEqual([
			{ day: 1, mealType: 'oběd' },
			{ day: 1, mealType: 'večeře' }
		]);
	});

	it('leaves out the slots before the cooking and those marked as not cooking', () => {
		const threeDays = emptyPlan('2026-12-21');
		const curry = addCooking(threeDays, 'Kari', MONDAY_DINNER);
		setNotCooking(threeDays, TUESDAY_LUNCH, true);

		expect(slotsForLeftovers(threeDays, curry, 2)).toEqual([{ day: 1, mealType: 'večeře' }]);
	});
});

describe('notCookingNote', () => {
	it('gives the note of a slot marked as not cooking and nothing for any other', () => {
		const eatingOut = plan({ notCooking: [{ slot: MONDAY_LUNCH, note: 'restaurace' }] });

		expect(notCookingNote(eatingOut, MONDAY_LUNCH)).toBe('restaurace');
		expect(notCookingNote(eatingOut, MONDAY_DINNER)).toBeUndefined();
	});
});

describe('timeLimitIn', () => {
	const limited = plan({
		timeLimits: [{ mealType: 'oběd', minutes: 30 }],
		timeLimitOverrides: [
			{ slot: TUESDAY_LUNCH, limit: 'unlimited' },
			{ slot: MONDAY_DINNER, limit: 0 }
		]
	});

	it('gives the limit of the meal type, and nothing for a meal type without one', () => {
		expect(timeLimitIn(limited, MONDAY_LUNCH)).toBe(30);
		expect(timeLimitIn(plan({}), MONDAY_LUNCH)).toBeUndefined();
	});

	it('gives the limit the slot has of its own before that of its meal type', () => {
		expect(timeLimitIn(limited, TUESDAY_LUNCH)).toBeUndefined();
		expect(timeLimitIn(limited, MONDAY_DINNER)).toBe(0);
	});
});

describe('hasTimeToCook', () => {
	it('is false only for a slot limited to no minutes', () => {
		const limited = plan({ timeLimitOverrides: [{ slot: MONDAY_DINNER, limit: 0 }] });

		expect(hasTimeToCook(limited, MONDAY_DINNER)).toBe(false);
		expect(hasTimeToCook(limited, MONDAY_LUNCH)).toBe(true);
	});
});
