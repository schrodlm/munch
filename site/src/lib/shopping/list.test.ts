import { describe, expect, it } from 'vitest';
import type { Cooking, MealPlan, MealSlot } from '../plan/plan';
import { buildSeedData, type SeedData } from '../seed/build';
import {
	computeShoppingList,
	isTicked,
	openLines,
	tickedLines,
	type ShoppingList
} from './list';

const CATALOGUE = {
	'/c/zelenina.yaml': [
		'cibule: {measure: g, unit: ks, per: {ks: 150}}',
		'mrkev: {measure: g, unit: g}',
		'česnek: {measure: g, unit: stroužky, per: {stroužky: 5}}'
	].join('\n'),
	'/c/mléčné.yaml': 'vejce: {measure: ks, unit: ks}\nmáslo: {measure: g, unit: g, per: {lžíce: 15}}',
	'/c/trvanlivé.yaml': 'rýže: {measure: g, unit: g}\nkuskus: {measure: g, unit: g}',
	'/c/koření.yaml': [
		'sůl: {measure: g, unit: lžičky, per: {lžičky: 6}, staple: true}',
		'kmín: {measure: g, unit: lžičky, per: {lžičky: 2}}',
		'bobkový list: {measure: ks, unit: ks}'
	].join('\n'),
	'/c/ovoce.yaml': 'citron: {measure: g, unit: ks, per: {ks: 100}}'
};

function recipeText(title: string, servings: number, body: string, role = 'hlavní jídlo'): string {
	return `---\ntitle: ${title}\nrole: ${role}\nservings: ${servings}\n---\n\n${body}\n`;
}

function seedWith(...recipes: string[]): SeedData {
	const texts: Record<string, string> = {};
	recipes.forEach((text, index) => {
		texts[`/r/${index}.cook`] = text;
	});
	const result = buildSeedData(CATALOGUE, texts);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems, null, 2));
	}
	return result.data;
}

const LUNCH: MealSlot = { day: 0, mealType: 'oběd' };
const NEXT_LUNCH: MealSlot = { day: 1, mealType: 'oběd' };

function cooking(recipe: string, changes: Partial<Cooking> = {}): Cooking {
	return { id: recipe, recipe, feeds: [LUNCH], chosenAlternatives: {}, optionalOn: [], proposed: false, ...changes };
}

function planOf(people: number, ...cookings: Cooking[]): MealPlan {
	return {
		startDate: '2026-12-21',
		days: 2,
		people,
		mealTypes: ['oběd'],
		peopleOverrides: [],
		notCooking: [],
		timeLimits: [],
		timeLimitOverrides: [],
		cookings
	};
}

/** The list as "section: name amount", which reads at a glance in an assertion. */
function summary(list: ShoppingList): string[] {
	const rows: string[] = [];
	for (const section of list.sections) {
		for (const line of section.lines) {
			rows.push(`${section.section}: ${line.ingredient.name} ${amountText(line.amount)}`);
		}
	}
	for (const line of list.usuallyAtHome) {
		rows.push(`usually at home: ${line.ingredient.name} ${amountText(line.amount)}`);
	}
	return rows;
}

function amountText(amount: number | undefined): string {
	return amount === undefined ? 'no amount' : String(amount);
}

describe('computeShoppingList', () => {
	it('scales every amount by the people eating divided by the servings of the recipe', () => {
		const seed = seedWith(recipeText('Rýže', 4, 'Uvařte @rýže|rýži{300%g}.'));

		expect(summary(computeShoppingList(planOf(2, cooking('Rýže')), seed))).toEqual([
			'trvanlivé: rýže 150'
		]);
	});

	it('adds up one ingredient from several recipes and names the recipes it comes from', () => {
		const seed = seedWith(
			recipeText('Polévka', 2, 'Nakrájejte @mrkev{200%g}.'),
			recipeText('Salát', 2, 'Nastrouhejte @mrkev{130%g}.')
		);

		const list = computeShoppingList(planOf(2, cooking('Polévka'), cooking('Salát')), seed);

		expect(summary(list)).toEqual(['zelenina: mrkev 330']);
		expect(list.sections[0].lines[0].sources).toEqual(['Polévka', 'Salát']);
	});

	it('adds an ingredient used twice in one recipe, the second time marked as reused', () => {
		const seed = seedWith(recipeText('Kaše', 2, 'Vařte @mrkev{100%g}. Přidejte zbylou @&mrkev{50%g}.'));

		const list = computeShoppingList(planOf(2, cooking('Kaše')), seed);

		expect(summary(list)).toEqual(['zelenina: mrkev 150']);
		expect(list.sections[0].lines[0].sources).toEqual(['Kaše']);
	});

	it('converts the unit of the recipe to the shopping measure of the ingredient', () => {
		const seed = seedWith(recipeText('Topinky', 2, 'Rozpusťte @máslo{2%lžíce}.'));

		expect(summary(computeShoppingList(planOf(2, cooking('Topinky')), seed))).toEqual([
			'mléčné: máslo 30'
		]);
	});

	it('counts a range as its upper end', () => {
		const seed = seedWith(recipeText('Omeleta', 2, 'Rozšlehejte @vejce{2-3%ks}.'));

		expect(summary(computeShoppingList(planOf(2, cooking('Omeleta')), seed))).toEqual([
			'mléčné: vejce 3'
		]);
	});

	it('rounds grams up to tens and pieces up to whole pieces', () => {
		const seed = seedWith(recipeText('Omeleta', 4, 'Smíchejte @vejce{3%ks} a @mrkev{125%g}.'));

		expect(summary(computeShoppingList(planOf(3, cooking('Omeleta')), seed))).toEqual([
			'zelenina: mrkev 100',
			'mléčné: vejce 3'
		]);
	});

	it('does not round up an amount that only a rounding error lifts above a whole number', () => {
		// 7 servings, 5 at lunch and 2 the next day: 27 × (7 / 3) comes out as 63.00000000000001.
		const seed = seedWith(recipeText('Omeleta', 3, 'Rozšlehejte @vejce{27%ks}.'));
		const plan = planOf(2, cooking('Omeleta', { feeds: [LUNCH, NEXT_LUNCH] }));
		plan.peopleOverrides.push({ slot: LUNCH, people: 5 });

		expect(summary(computeShoppingList(plan, seed))).toEqual(['mléčné: vejce 63']);
	});

	it('gives whole pieces and their weight for an ingredient weighed in grams but bought by the piece', () => {
		const seed = seedWith(recipeText('Guláš', 2, 'Nakrájejte @cibule|cibuli{3%ks} a ještě @cibule{100%g}.'));

		const list = computeShoppingList(planOf(2, cooking('Guláš')), seed);

		expect(list.sections[0].lines[0]).toMatchObject({
			ingredient: { name: 'cibule' },
			pieces: 4,
			amount: 600
		});
	});

	it('gives no amount for a spice', () => {
		const seed = seedWith(recipeText('Guláš', 2, 'Přidejte @kmín{1%lžičky} a @bobkový list{2%ks}.'));

		expect(summary(computeShoppingList(planOf(2, cooking('Guláš')), seed))).toEqual([
			'koření: bobkový list no amount',
			'koření: kmín no amount'
		]);
	});

	it('puts staples and ingredients used only to taste among what is usually at home', () => {
		const seed = seedWith(recipeText('Guláš', 2, 'Osolte @sůl|solí{1%lžičky} a přidejte @česnek{}.'));

		const list = computeShoppingList(planOf(2, cooking('Guláš')), seed);

		expect(summary(list)).toEqual(['usually at home: česnek no amount', 'usually at home: sůl no amount']);
	});

	it('keeps an ingredient with an amount in its section when another recipe uses it to taste', () => {
		const seed = seedWith(
			recipeText('Guláš', 2, 'Přidejte @česnek{2%stroužky}.'),
			recipeText('Salát', 2, 'Dochuťte @česnek|česnekem{}.')
		);

		const list = computeShoppingList(planOf(2, cooking('Guláš'), cooking('Salát')), seed);

		expect(summary(list)).toEqual(['zelenina: česnek 10']);
	});

	it('counts the default ingredient unless the household picked an alternative', () => {
		const seed = seedWith(recipeText('Příloha', 2, 'Uvařte @rýže|rýži{200%g}/@kuskus{150%g}.'));

		const byDefault = computeShoppingList(planOf(2, cooking('Příloha')), seed);
		const picked = computeShoppingList(
			planOf(2, cooking('Příloha', { chosenAlternatives: { rýže: 'kuskus' } })),
			seed
		);

		expect(summary(byDefault)).toEqual(['trvanlivé: rýže 200']);
		expect(summary(picked)).toEqual(['trvanlivé: kuskus 150']);
	});

	it('leaves an optional ingredient out unless the household switched it on', () => {
		const seed = seedWith(recipeText('Lívance', 2, 'Podávejte s @?máslo|máslem{20%g}.'));

		const off = computeShoppingList(planOf(2, cooking('Lívance')), seed);
		const on = computeShoppingList(planOf(2, cooking('Lívance', { optionalOn: ['máslo'] })), seed);

		expect(summary(off)).toEqual([]);
		expect(summary(on)).toEqual(['mléčné: máslo 20']);
	});

	it('expands a linked recipe into its ingredients, scaled to the servings asked for, under the recipe of the plan', () => {
		const seed = seedWith(
			recipeText('Rýže', 4, 'Uvařte @rýže|rýži{300%g}.', 'příloha'),
			recipeText('Kari', 4, 'Podávejte s @[[Rýže]]|rýží{4%porce} a @mrkev|mrkví{200%g}.')
		);

		const list = computeShoppingList(planOf(2, cooking('Kari')), seed);

		expect(summary(list)).toEqual(['zelenina: mrkev 100', 'trvanlivé: rýže 150']);
		expect(list.sections[1].lines[0].sources).toEqual(['Kari']);
	});

	it('does not add the side of a recipe unless the meal plan has a cooking of it', () => {
		const seed = seedWith(
			recipeText('Rýže', 4, 'Uvařte @rýže|rýži{300%g}.', 'příloha'),
			`---\ntitle: Kari\nrole: hlavní jídlo\nservings: 2\nsides: ["[[Rýže]]"]\nneeds side: true\n---\n\nUvařte @mrkev{200%g}.\n`
		);

		const alone = computeShoppingList(planOf(2, cooking('Kari')), seed);
		const withSide = computeShoppingList(planOf(2, cooking('Kari'), cooking('Rýže')), seed);

		expect(summary(alone)).toEqual(['zelenina: mrkev 200']);
		expect(summary(withSide)).toEqual(['zelenina: mrkev 200', 'trvanlivé: rýže 150']);
	});

	it('buys for the people of every slot a cooking feeds', () => {
		const seed = seedWith(recipeText('Rýže', 4, 'Uvařte @rýže|rýži{300%g}.'));
		const leftovers = cooking('Rýže', { feeds: [LUNCH, NEXT_LUNCH] });

		expect(summary(computeShoppingList(planOf(2, leftovers), seed))).toEqual(['trvanlivé: rýže 300']);
	});

	it('uses the default ingredients of a linked recipe, whatever the household picked on the recipe that links it', () => {
		const seed = seedWith(
			recipeText('Rýže', 2, 'Uvařte @rýže|rýži{200%g}/@kuskus{} s @?máslo|máslem{10%g}.', 'příloha'),
			recipeText('Kari', 2, 'Podávejte s @[[Rýže]]{2%porce}, @rýže{50%g}/@kuskus{} a @?máslo{20%g}.')
		);
		const picked = cooking('Kari', { chosenAlternatives: { rýže: 'kuskus' }, optionalOn: ['máslo'] });

		expect(summary(computeShoppingList(planOf(2, picked), seed))).toEqual([
			'mléčné: máslo 20',
			'trvanlivé: kuskus 50',
			'trvanlivé: rýže 200'
		]);
	});

	it('adds nothing for a cooking whose only slot is marked as not cooking', () => {
		const seed = seedWith(recipeText('Rýže', 4, 'Uvařte @rýže|rýži{300%g}.'));
		const plan = planOf(2, cooking('Rýže'));
		plan.notCooking.push({ slot: LUNCH, note: '' });

		expect(summary(computeShoppingList(plan, seed))).toEqual([]);
	});

	it('orders sections the way a shop is walked and the lines of a section by name', () => {
		const seed = seedWith(
			recipeText('Všechno', 2, 'Vezměte @rýže{100%g}, @mrkev{100%g}, @citron{1%ks}, @cibule{1%ks} a @vejce{1%ks}.')
		);

		expect(summary(computeShoppingList(planOf(2, cooking('Všechno')), seed))).toEqual([
			'ovoce: citron 100',
			'zelenina: cibule 150',
			'zelenina: mrkev 100',
			'mléčné: vejce 1',
			'trvanlivé: rýže 100'
		]);
	});

	it('names a recipe of the plan that does not exist and counts the rest', () => {
		const seed = seedWith(recipeText('Rýže', 4, 'Uvařte @rýže|rýži{300%g}.'));

		const gone = cooking('Smazaný recept');
		const list = computeShoppingList(planOf(2, cooking('Rýže'), gone, gone), seed);

		expect(list.missingRecipes).toEqual(['Smazaný recept']);
		expect(summary(list)).toEqual(['trvanlivé: rýže 150']);
	});
});

describe('ticks', () => {
	const seed = seedWith(recipeText('Guláš', 2, 'Nakrájejte @mrkev{200%g} a osolte @sůl|solí{}.'));
	const list = computeShoppingList(planOf(2, cooking('Guláš')), seed);
	const carrot = list.sections[0].lines[0];
	const salt = list.usuallyAtHome[0];

	it('counts a line as ticked while it needs no more than when it was ticked', () => {
		expect(isTicked(carrot, [{ name: 'mrkev', amount: 200 }])).toBe(true);
		expect(isTicked(carrot, [{ name: 'mrkev', amount: 500 }])).toBe(true);
	});

	it('reopens a line that needs more than when it was ticked', () => {
		expect(isTicked(carrot, [{ name: 'mrkev', amount: 100 }])).toBe(false);
	});

	it('keeps a line without an amount ticked', () => {
		expect(isTicked(salt, [{ name: 'sůl', amount: undefined }])).toBe(true);
	});

	it('does not count a line as ticked by the tick of another ingredient', () => {
		expect(isTicked(carrot, [{ name: 'sůl', amount: undefined }])).toBe(false);
	});

	it('splits the lines of the list into open and ticked', () => {
		const ticks = [{ name: 'mrkev', amount: 200 }];

		expect(openLines(list.sections[0].lines, ticks)).toEqual([]);
		expect(openLines(list.usuallyAtHome, ticks)).toEqual([salt]);
		expect(tickedLines(list, ticks)).toEqual([carrot]);
	});
});
