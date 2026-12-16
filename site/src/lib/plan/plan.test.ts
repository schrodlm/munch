import { describe, expect, it } from 'vitest';
import {
	coversSlot,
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
		cookings: [],
		...changes
	};
}

function cooking(feeds: MealSlot[]): Cooking {
	return { id: 'a', recipe: 'Kari', feeds, chosenAlternatives: {}, optionalOn: [] };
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
