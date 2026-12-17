import { describe, expect, it } from 'vitest';
import type { Ingredient } from '../catalogue/catalogue';
import { checkRecipe } from './check';
import { parseRecipe } from './parse';
import type { Recipe } from './recipe';

function recipe(title: string, role: string, body: string, extraHeader = ''): Recipe {
	const result = parseRecipe(
		`---\ntitle: ${title}\nrole: ${role}\nservings: 2\n${extraHeader}---\n\n${body}\n`
	);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems));
	}
	return result.recipe;
}

function titled(...recipes: Recipe[]): Map<string, Recipe> {
	return new Map(recipes.map((each) => [each.title, each]));
}

const onion: Ingredient = {
	name: 'cibule',
	section: 'zelenina',
	measure: 'g',
	unit: 'ks',
	per: new Map([['ks', 150]]),
	staple: false,
	allergens: []
};
const salt: Ingredient = {
	name: 'sůl',
	section: 'koření',
	measure: 'g',
	unit: 'g',
	per: new Map(),
	staple: true,
	allergens: []
};
const catalogue = new Map([
	[onion.name, onion],
	[salt.name, salt]
]);

const rice = recipe('Rýže', 'příloha', 'Uvařte.');

describe('checkRecipe', () => {
	it('finds no problem in a recipe whose ingredients, links and sides all exist', () => {
		const curry = recipe(
			'Kari',
			'hlavní jídlo',
			'Osmahněte @cibule|cibuli{2%ks}/@cibule{300%g} se @sůl|solí{} a podávejte s @[[Rýže]]|rýží{2%porce}.',
			'sides: ["[[Rýže]]"]\n'
		);

		expect(checkRecipe(curry, catalogue, titled(curry, rice))).toEqual([]);
	});

	it('reports an ingredient that is not in the catalogue on the line of its step', () => {
		const dragon = recipe('Drak', 'hlavní jídlo', 'Opečte @dračí maso{500%g}.');

		expect(checkRecipe(dragon, catalogue, titled(dragon))).toEqual([
			{ line: 7, column: 1, message: "'dračí maso' is not in the ingredient catalogue" }
		]);
	});

	it('reports an alternative that is not in the catalogue', () => {
		const soup = recipe('Polévka', 'polévka', 'Přidejte @cibule{1%ks}/@pórek{}.');

		expect(checkRecipe(soup, catalogue, titled(soup))).toMatchObject([
			{ message: "'pórek' is not in the ingredient catalogue" }
		]);
	});

	it('reports a unit the catalogue cannot convert, with the units it can', () => {
		const soup = recipe('Polévka', 'polévka', 'Přidejte @cibule{2%lžíce}.');

		expect(checkRecipe(soup, catalogue, titled(soup))).toEqual([
			{
				line: 7,
				column: 1,
				message: "'cibule' is written in 'lžíce', but the catalogue converts only: g, ks"
			}
		]);
	});

	it('reports an amount written without a unit', () => {
		const soup = recipe('Polévka', 'polévka', 'Přidejte @cibule{2}.');

		expect(checkRecipe(soup, catalogue, titled(soup))).toEqual([
			{ line: 7, column: 1, message: "'cibule' has an amount without a unit" }
		]);
	});

	it('reports a linked recipe that does not exist', () => {
		const curry = recipe('Kari', 'hlavní jídlo', 'Podávejte s @[[Kuskus]]{2%porce}.');

		expect(checkRecipe(curry, catalogue, titled(curry))).toEqual([
			{ line: 7, column: 1, message: "the linked recipe 'Kuskus' does not exist" }
		]);
	});

	it('reports a side that does not exist', () => {
		const curry = recipe('Kari', 'hlavní jídlo', 'Uvařte.', 'sides: ["[[Kuskus]]"]\n');

		expect(checkRecipe(curry, catalogue, titled(curry))).toEqual([
			{ line: 1, column: 1, message: "the side 'Kuskus' does not exist" }
		]);
	});

	it('reports a side that is not a side recipe', () => {
		const soup = recipe('Polévka', 'polévka', 'Uvařte.');
		const curry = recipe('Kari', 'hlavní jídlo', 'Uvařte.', 'sides: ["[[Polévka]]"]\n');

		expect(checkRecipe(curry, catalogue, titled(curry, soup))).toEqual([
			{ line: 1, column: 1, message: "the side 'Polévka' has the role 'polévka', not 'příloha'" }
		]);
	});

	it('reports a recipe that links to itself through another recipe', () => {
		const dough = recipe('Těsto', 'příloha', 'Smíchejte s @[[Kvásek]]{1%porce}.');
		const starter = recipe('Kvásek', 'příloha', 'Odeberte z @[[Těsto]]{1%porce}.');

		expect(checkRecipe(dough, catalogue, titled(dough, starter))).toEqual([
			{ line: 1, column: 1, message: 'the recipe links to itself, directly or through other recipes' }
		]);
	});

	it('reports a recipe that links to itself directly', () => {
		const dough = recipe('Těsto', 'příloha', 'Přidejte @[[Těsto]]{1%porce}.');

		expect(checkRecipe(dough, catalogue, titled(dough))).toMatchObject([
			{ message: 'the recipe links to itself, directly or through other recipes' }
		]);
	});

	it('reports a recipe that comes back to itself through a side', () => {
		const dip = recipe('Dip', 'příloha', 'Podávejte ke @[[Kari]]{1%porce}.');
		const curry = recipe('Kari', 'hlavní jídlo', 'Uvařte.', 'sides: ["[[Dip]]"]\n');

		expect(checkRecipe(curry, catalogue, titled(curry, dip))).toMatchObject([
			{ message: 'the recipe links to itself, directly or through other recipes' }
		]);
	});

	it('finds no problem in a recipe that links to recipes which link to each other', () => {
		const dough = recipe('Těsto', 'příloha', 'Smíchejte s @[[Kvásek]]{1%porce}.');
		const starter = recipe('Kvásek', 'příloha', 'Odeberte z @[[Těsto]]{1%porce}.');
		const bread = recipe('Chléb', 'příloha', 'Upečte @[[Těsto]]{1%porce}.');

		expect(checkRecipe(bread, catalogue, titled(bread, dough, starter))).toEqual([]);
	});
});
