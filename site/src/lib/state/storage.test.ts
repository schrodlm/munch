import { describe, expect, it } from 'vitest';
import { addCooking, emptyPlan, setNotCooking, setPeopleIn, setTimeLimit, setTimeLimitIn } from '../plan/edit';
import {
	readAvoidedAllergens,
	readSaved,
	readSavedRecipes,
	writeAvoidedAllergens,
	writeSaved,
	writeSavedRecipes,
	type Saved
} from './storage';

// What was saved, as loose JSON: the cases below break the typed shape on purpose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SavedJson = Record<string, any>;

function saved(): Saved {
	const plan = emptyPlan('2026-12-21');
	const curry = addCooking(plan, 'Kari', { day: 0, mealType: 'oběd' });
	curry.chosenAlternatives = { rýže: 'kuskus' };
	curry.optionalOn = ['máslo'];
	addCooking(plan, 'Polévka', { day: 0, mealType: 'večeře' });
	setNotCooking(plan, { day: 1, mealType: 'večeře' }, true);
	setPeopleIn(plan, { day: 2, mealType: 'oběd' }, 4);
	setTimeLimit(plan, 'oběd', 30);
	setTimeLimitIn(plan, { day: 1, mealType: 'oběd' }, 0);
	return {
		plan,
		ticks: [
			{ name: 'cibule', amount: 300 },
			{ name: 'sůl', amount: undefined }
		],
		extras: [{ id: '1', text: 'toaletní papír', ticked: false }]
	};
}

function changed(change: (value: SavedJson) => void): string {
	const value: SavedJson = JSON.parse(writeSaved(saved()));
	change(value);
	return JSON.stringify(value);
}

describe('readSaved', () => {
	it('reads back what was written', () => {
		expect(readSaved(writeSaved(saved()))).toEqual(saved());
	});

	it('gives nothing when nothing was saved', () => {
		expect(readSaved(null)).toBeUndefined();
	});

	it('gives nothing for text that is not JSON', () => {
		expect(readSaved('{"version": 1,')).toBeUndefined();
	});

	it.each<[string, (value: SavedJson) => void]>([
		['another version', (value) => (value.version = 0)],
		['no plan', (value) => delete value.plan],
		['eight days', (value) => (value.plan.days = 8)],
		['six people', (value) => (value.plan.people = 6)],
		['an unknown meal type', (value) => value.plan.mealTypes.push('svačina')],
		['a cooking that feeds no slot', (value) => (value.plan.cookings[0].feeds = [])],
		['a slot on a day past the last', (value) => (value.plan.cookings[0].feeds[0].day = 7)],
		['a cooking without a recipe', (value) => delete value.plan.cookings[0].recipe],
		['an id that is not a whole number', (value) => (value.plan.cookings[0].id = 'a')],
		['two cookings with one id', (value) => (value.plan.cookings[1].id = value.plan.cookings[0].id)],
		['a picked alternative that is not text', (value) => (value.plan.cookings[0].chosenAlternatives.rýže = 5)],
		['an optional ingredient that is not text', (value) => value.plan.cookings[0].optionalOn.push(5)],
		['a slot with six people', (value) => (value.plan.peopleOverrides[0].people = 6)],
		['a not cooking entry without a note', (value) => delete value.plan.notCooking[0].note],
		['a cooking that does not say whether it was proposed', (value) => delete value.plan.cookings[0].proposed],
		['no time limits', (value) => delete value.plan.timeLimits],
		['a time limit of less than no minutes', (value) => (value.plan.timeLimits[0].minutes = -5)],
		['a time limit of more minutes than a day has', (value) => (value.plan.timeLimits[0].minutes = 1441)],
		['a time limit for an unknown meal type', (value) => (value.plan.timeLimits[0].mealType = 'svačina')],
		['no time limits of single slots', (value) => delete value.plan.timeLimitOverrides],
		['a slot limited to something that is not minutes', (value) => (value.plan.timeLimitOverrides[0].limit = 'short')],
		['a tick without a name', (value) => delete value.ticks[0].name],
		['a tick whose amount is text', (value) => (value.ticks[0].amount = '300')],
		['an extra item without text', (value) => delete value.extras[0].text]
	])('gives nothing for saved data with %s', (_what, change) => {
		expect(readSaved(changed(change))).toBeUndefined();
	});
});

describe('readSavedRecipes', () => {
	const recipes = [
		{ id: '1', text: '---\ntitle: Guláš\n---\n' },
		{ id: '3', text: 'not a recipe yet' }
	];

	it('reads back what writeSavedRecipes wrote, whatever the texts hold', () => {
		expect(readSavedRecipes(writeSavedRecipes(recipes))).toEqual(recipes);
	});

	it('gives no recipes when nothing was saved or what was saved is not JSON', () => {
		expect(readSavedRecipes(null)).toEqual([]);
		expect(readSavedRecipes('{"version": 1, "recipes": [')).toEqual([]);
	});

	it('gives no recipes for another version', () => {
		expect(readSavedRecipes(JSON.stringify({ version: 2, recipes }))).toEqual([]);
	});

	it('gives no recipes when one of them lacks its text or its id is not a whole number', () => {
		expect(readSavedRecipes(JSON.stringify({ version: 1, recipes: [{ id: '1' }] }))).toEqual([]);
		expect(readSavedRecipes(JSON.stringify({ version: 1, recipes: [{ id: 'a', text: '' }] }))).toEqual([]);
	});

	it('gives no recipes when two of them share an id', () => {
		const twice = [recipes[0], recipes[0]];

		expect(readSavedRecipes(JSON.stringify({ version: 1, recipes: twice }))).toEqual([]);
	});
});

describe('readAvoidedAllergens', () => {
	it('reads back what writeAvoidedAllergens wrote', () => {
		expect(readAvoidedAllergens(writeAvoidedAllergens(['lepek', 'mléko']))).toEqual(['lepek', 'mléko']);
	});

	it('gives no allergens when nothing was saved or what was saved is not JSON', () => {
		expect(readAvoidedAllergens(null)).toEqual([]);
		expect(readAvoidedAllergens('{')).toEqual([]);
	});

	it('gives no allergens for another version', () => {
		expect(readAvoidedAllergens('{"version":0,"allergens":["lepek"]}')).toEqual([]);
	});

	it('leaves out a name that is not an allergen and keeps the rest', () => {
		expect(readAvoidedAllergens('{"version":1,"allergens":["lepek","laktóza"]}')).toEqual(['lepek']);
	});
});
