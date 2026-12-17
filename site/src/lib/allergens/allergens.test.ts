import { describe, expect, it } from 'vitest';
import type { Allergen, Ingredient } from '../catalogue/catalogue';
import { parseRecipe } from '../recipe/parse';
import type { Recipe } from '../recipe/recipe';
import { allergensOf, conflictOf, conflictsIn } from './allergens';

function ingredient(name: string, allergens: Allergen[]): Ingredient {
	return { name, section: 'trvanlivé', measure: 'g', unit: 'g', per: new Map(), staple: false, allergens };
}

const CATALOGUE = new Map(
	[
		ingredient('mouka', ['lepek']),
		ingredient('mléko', ['mléko']),
		ingredient('vejce', ['vejce']),
		ingredient('rýže', []),
		ingredient('sójová omáčka', ['sója', 'lepek'])
	].map((each) => [each.name, each])
);

function recipe(title: string, body: string): Recipe {
	const result = parseRecipe(`---\ntitle: ${title}\nservings: 2\nrole: kompletní jídlo\n---\n\n${body}\n`);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems));
	}
	return result.recipe;
}

function recipesOf(...recipes: Recipe[]): Map<string, Recipe> {
	return new Map(recipes.map((each) => [each.title, each]));
}

describe('allergensOf', () => {
	it('gathers the allergens of the ingredients once each, in the order of the list of allergens', () => {
		const pancakes = recipe('Palačinky', 'Smíchejte @mléko{300%ml}, @vejce{2%ks} a @mouka{200%g}, pak @sójová omáčka{10%ml}.');

		expect(allergensOf(pancakes, recipesOf(pancakes), CATALOGUE)).toEqual({
			allergens: ['lepek', 'vejce', 'sója', 'mléko'],
			unknown: []
		});
	});

	it('counts in an alternative and an optional ingredient', () => {
		const rice = recipe('Rýže', 'Uvařte @rýže{200%g}/@mouka{200%g} a přidejte @?mléko{100%ml}.');

		expect(allergensOf(rice, recipesOf(rice), CATALOGUE).allergens).toEqual(['lepek', 'mléko']);
	});

	it('counts in a recipe it links, also when the two link each other', () => {
		const sauce = recipe('Omáčka', 'Zahřejte @mléko{300%ml} a @[[Rizoto]]{1%porce}.');
		const risotto = recipe('Rizoto', 'Uvařte @rýže{200%g} a přidejte @[[Omáčka]]{2%porce}.');

		expect(allergensOf(risotto, recipesOf(sauce, risotto), CATALOGUE).allergens).toEqual(['mléko']);
	});

	it('names the ingredients the shared catalogue does not hold', () => {
		const rice = recipe('Rýže', 'Uvařte @rýže{200%g} a @divoká rýže{50%g}.');

		expect(allergensOf(rice, recipesOf(rice), CATALOGUE).unknown).toEqual(['divoká rýže']);
	});
});

describe('conflictOf', () => {
	const contained = { allergens: ['lepek' as const, 'mléko' as const], unknown: [] };

	it('is nothing for a household that avoids nothing, whatever the recipe holds', () => {
		expect(conflictOf({ allergens: ['lepek'], unknown: ['divoká rýže'] }, [])).toBeUndefined();
	});

	it('is nothing when the recipe holds none of the avoided allergens', () => {
		expect(conflictOf(contained, ['vejce'])).toBeUndefined();
	});

	it('names the avoided allergens the recipe holds', () => {
		expect(conflictOf(contained, ['mléko', 'vejce'])).toEqual({ allergens: ['mléko'], unknown: [] });
	});

	it('names the ingredients nothing is known about as soon as the household avoids anything', () => {
		expect(conflictOf({ allergens: [], unknown: ['divoká rýže'] }, ['vejce'])).toEqual({
			allergens: [],
			unknown: ['divoká rýže']
		});
	});
});

describe('conflictsIn', () => {
	it('holds only the recipes with a conflict, by title', () => {
		const milky = recipe('Kaše', 'Uvařte @mléko{300%ml}.');
		const plain = recipe('Rýže', 'Uvařte @rýže{200%g}.');

		const conflicts = conflictsIn(recipesOf(milky, plain), CATALOGUE, ['mléko']);

		expect(Array.from(conflicts.keys())).toEqual(['Kaše']);
	});
});
