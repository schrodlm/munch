import { describe, expect, it } from 'vitest';
import { emptyPlan, addCooking } from '../plan/edit';
import { buildSeedData, type SeedData } from '../seed/build';
import { computeShoppingList } from '../shopping/list';
import {
	buildLibrary,
	householdRecipeTitled,
	type HouseholdRecipe,
	type Library,
	type SavedRecipe
} from './library';

const HEADER = 'role: hlavní jídlo\nmeal types: [oběd]\nservings: 2';

function recipeText(title: string, steps: string): string {
	return `---\ntitle: ${title}\n${HEADER}\n---\n\n${steps}\n`;
}

function seedData(): SeedData {
	const result = buildSeedData(
		{ '/c/zelenina.yaml': 'cibule: {measure: g, unit: ks, per: {ks: 150}}' },
		{ '/r/Rýže.cook': '---\ntitle: Rýže\nrole: příloha\nservings: 2\n---\n\nUvařte.\n' }
	);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems));
	}
	return result.data;
}

function library(...texts: string[]): Library {
	const saved: SavedRecipe[] = texts.map((text, index) => ({ id: String(index + 1), text }));
	return buildLibrary(seedData(), saved);
}

function messages(recipe: HouseholdRecipe): string[] {
	return recipe.problems.map((problem) => problem.message);
}

describe('buildLibrary', () => {
	it('puts a household recipe without a problem among the seed recipes', () => {
		const built = library(recipeText('Cibulačka', 'Nakrájejte @cibule{2%ks}.'));

		expect([...built.recipes.keys()]).toEqual(['Rýže', 'Cibulačka']);
		expect(built.household).toMatchObject([
			{ id: '1', title: 'Cibulačka', recipe: { servings: 2 }, problems: [], notes: [] }
		]);
	});

	it('keeps a text that cannot be read, with its problems and without a title', () => {
		const built = library('Nakrájejte cibuli.');

		expect([...built.recipes.keys()]).toEqual(['Rýže']);
		expect(built.household[0].title).toBeUndefined();
		expect(built.household[0].problems).toHaveLength(1);
	});

	it('refuses a title that a seed recipe has, and leaves the seed recipe in place', () => {
		const built = library(recipeText('rýže', 'Uvařte @cibule{1%ks}.'));

		expect(messages(built.household[0])).toEqual([
			"there already is a recipe called 'Rýže'; give this one another title"
		]);
		expect(built.household[0].recipe).toBeUndefined();
		expect(built.recipes.get('Rýže')?.role).toBe('příloha');
		expect(built.recipes.has('rýže')).toBe(false);
	});

	it('refuses a title without a letter or digit', () => {
		const built = library(recipeText('"!?"', 'Vařte.'));

		expect(messages(built.household[0])).toEqual([
			"the title '!?' has no letter or digit to make a web address from"
		]);
	});

	it('refuses the later of two household recipes with one title', () => {
		const built = library(recipeText('Guláš', 'Vařte.'), recipeText('Guláš', 'Duste.'));

		expect(built.household.map((each) => each.problems.length)).toEqual([0, 1]);
		expect(built.recipes.get('Guláš')?.steps[0].pieces).toEqual([{ kind: 'text', value: 'Vařte.' }]);
	});

	it('lets a household recipe link to a seed recipe and to another household recipe', () => {
		const built = library(
			recipeText('Guláš', 'Podávejte s @[[Rýže]]{2%porce} a @[[Zelí]]{2%porce}.'),
			recipeText('Zelí', 'Duste @cibule{1%ks}.')
		);

		expect(built.household.map((each) => each.problems)).toEqual([[], []]);
	});

	it('leaves out a recipe whose check finds a problem, and reports the problem', () => {
		const built = library(recipeText('Guláš', 'Podávejte s @[[Knedlík]]{2%porce}.'));

		expect(messages(built.household[0])).toEqual(["the linked recipe 'Knedlík' does not exist"]);
		expect(built.recipes.has('Guláš')).toBe(false);
	});

	it('leaves out a recipe that links to a household recipe with a problem', () => {
		const built = library(
			recipeText('Guláš', 'Podávejte s @[[Zelí]]{2%porce}.'),
			recipeText('Zelí', 'Podávejte s @[[Knedlík]]{2%porce}.')
		);

		expect(messages(built.household[0])).toEqual(["the linked recipe 'Zelí' does not exist"]);
		expect([...built.recipes.keys()]).toEqual(['Rýže']);
	});

	it('keeps the household recipes in the order they were saved in', () => {
		const built = library('nic', recipeText('Guláš', 'Vařte.'), recipeText('Rýže', 'Vařte.'));

		expect(built.household.map((each) => each.id)).toEqual(['1', '2', '3']);
	});
});

describe('householdRecipeTitled', () => {
	it('finds the household recipe that can be planned under the title', () => {
		const built = library('nic', recipeText('Guláš', 'Vařte.'));

		expect(householdRecipeTitled(built, 'Guláš')?.id).toBe('2');
	});

	it('finds nothing for a seed recipe or for a household recipe with a problem', () => {
		const built = library(recipeText('Guláš', 'Podávejte s @[[Knedlík]]{2%porce}.'));

		expect(householdRecipeTitled(built, 'Rýže')).toBeUndefined();
		expect(householdRecipeTitled(built, 'Guláš')).toBeUndefined();
	});
});

describe('an ingredient the catalogue lacks', () => {
	it('gets a stand-in under "ostatní" in the measure it is written in, and a note', () => {
		const built = library(recipeText('Polévka', 'Nakrájejte @dýně{800%g} a @cibule{1%ks}.'));

		expect(built.catalogue.get('dýně')).toEqual({
			name: 'dýně',
			section: 'ostatní',
			measure: 'g',
			unit: 'g',
			per: new Map(),
			staple: false,
			allergens: []
		});
		expect(built.household[0].problems).toEqual([]);
		expect(built.household[0].notes).toEqual([
			{
				line: 8,
				column: 1,
				message:
					"'dýně' is not in the ingredient catalogue: it is bought under 'ostatní' and its amount can only be written in g"
			}
		]);
	});

	it('is noted once for a recipe that uses it twice', () => {
		const built = library(recipeText('Polévka', 'Nakrájejte @dýně{800%g}.\n\nPřidejte @dýně{100%g}.'));

		expect(built.household[0].notes).toHaveLength(1);
	});

	it('is counted in pieces when no recipe gives it an amount', () => {
		const built = library(recipeText('Polévka', 'Ochuťte @lovečkem{}.'));

		expect(built.catalogue.get('lovečkem')?.measure).toBe('ks');
		expect(built.household[0].problems).toEqual([]);
	});

	it('is a problem when written in a unit that is not a measure', () => {
		const built = library(recipeText('Polévka', 'Přidejte @sójová omáčka{2%lžíce}.'));

		expect(messages(built.household[0])).toEqual([
			"'sójová omáčka' is written in 'lžíce', but the catalogue converts only: ks"
		]);
		expect(built.recipes.has('Polévka')).toBe(false);
	});

	it('takes its measure from the first recipe, and is a problem in a recipe that writes it in another', () => {
		const built = library(
			recipeText('Polévka', 'Nakrájejte @dýně{800%g}.'),
			recipeText('Koláč', 'Nakrájejte @dýně{1%ks}.')
		);

		expect(built.household[0].problems).toEqual([]);
		expect(messages(built.household[1])).toEqual([
			"'dýně' is written in 'ks', but the catalogue converts only: g"
		]);
	});

	it('is added up on the shopping list across the household recipes that use it', () => {
		const built = library(
			recipeText('Polévka', 'Nakrájejte @dýně{800%g}.'),
			recipeText('Koláč', 'Nastrouhejte @dýně{300%g}.')
		);
		const plan = emptyPlan('2026-12-21');
		addCooking(plan, 'Polévka', { day: 0, mealType: 'oběd' });
		addCooking(plan, 'Koláč', { day: 1, mealType: 'oběd' });

		const list = computeShoppingList(plan, built);

		expect(list.sections).toMatchObject([
			{ section: 'ostatní', lines: [{ amount: 1100, sources: ['Polévka', 'Koláč'] }] }
		]);
	});
});
