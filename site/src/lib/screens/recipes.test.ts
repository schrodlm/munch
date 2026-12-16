import { describe, expect, it } from 'vitest';
import { addCooking, emptyPlan } from '../plan/edit';
import type { MealSlot } from '../plan/plan';
import { parseRecipe } from '../recipe/parse';
import type { Recipe } from '../recipe/recipe';
import { matchesSearch, recipesForSlot, slotHasSide, sortedByTitle } from './recipes';

function recipe(title: string, role: string, mealTypes: string): Recipe {
	const result = parseRecipe(
		`---\ntitle: ${title}\nrole: ${role}\nmeal types: [${mealTypes}]\nservings: 2\n---\n\nUvařte.\n`
	);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems));
	}
	return result.recipe;
}

const porridge = recipe('Ovesná kaše', 'kompletní jídlo', 'snídaně');
const curry = recipe('Kari', 'hlavní jídlo', 'oběd, večeře');
const rice = recipe('Rýže', 'příloha', '');
const shakshuka = recipe('Šakšuka', 'kompletní jídlo', 'snídaně, večeře');

describe('sortedByTitle', () => {
	it('sorts by title the Czech way, a letter with a háček after the plain one', () => {
		const sorted = sortedByTitle([shakshuka, rice, curry, porridge]);

		expect(sorted.map((each) => each.title)).toEqual(['Kari', 'Ovesná kaše', 'Rýže', 'Šakšuka']);
	});
});

describe('recipesForSlot', () => {
	it('offers the dishes written for the meal type, and every side', () => {
		const offered = recipesForSlot([porridge, curry, rice, shakshuka], 'večeře');

		expect(offered.map((each) => each.title)).toEqual(['Kari', 'Rýže', 'Šakšuka']);
	});
});

describe('matchesSearch', () => {
	it('finds a title typed without accents and in any case', () => {
		expect(matchesSearch(shakshuka, 'SAKS', undefined)).toBe(true);
		expect(matchesSearch(curry, 'saks', undefined)).toBe(false);
	});

	it('matches every recipe when nothing is typed', () => {
		expect(matchesSearch(curry, '', undefined)).toBe(true);
	});

	it('keeps only the recipes of the picked meal type', () => {
		expect(matchesSearch(curry, '', 'oběd')).toBe(true);
		expect(matchesSearch(curry, '', 'snídaně')).toBe(false);
	});
});

describe('slotHasSide', () => {
	const recipes = new Map([
		[curry.title, curry],
		[rice.title, rice]
	]);
	const lunch: MealSlot = { day: 0, mealType: 'oběd' };

	it('says yes once a side is among the cookings of the slot', () => {
		const plan = emptyPlan('2026-12-21');
		addCooking(plan, 'Kari', lunch);
		expect(slotHasSide(plan, lunch, recipes)).toBe(false);

		addCooking(plan, 'Rýže', lunch);
		expect(slotHasSide(plan, lunch, recipes)).toBe(true);
	});
});
