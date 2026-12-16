import { describe, expect, it } from 'vitest';
import { choicesOf, ingredientLines, scaleAmount } from './lines';
import { parseRecipe } from './parse';
import type { Recipe } from './recipe';

function recipe(body: string): Recipe {
	const result = parseRecipe(`---\ntitle: Jídlo\nrole: hlavní jídlo\nservings: 2\n---\n\n${body}\n`);
	if (!result.ok) {
		throw new Error(JSON.stringify(result.problems));
	}
	return result.recipe;
}

describe('ingredientLines', () => {
	it('lists each ingredient once, in the order the steps use them', () => {
		const lines = ingredientLines(recipe('Nakrájejte @cibule{1%ks}.\n\nPřidejte @mrkev{200%g}.'));

		expect(lines.map((line) => line.options[0].name)).toEqual(['cibule', 'mrkev']);
	});

	it('adds up an ingredient used in two steps in the same unit', () => {
		const lines = ingredientLines(recipe('Vařte @voda{300%ml}.\n\nPřilijte zbylou @&voda{100%ml}.'));

		expect(lines).toMatchObject([
			{ options: [{ name: 'voda', amount: { low: 400, high: 400, unit: 'ml' } }] }
		]);
	});

	it('keeps two uses apart when their units differ or one has no amount', () => {
		const lines = ingredientLines(recipe('Přidejte @sůl{1%lžičky}, pak @sůl{5%g} a dochuťte @sůl|solí{}.'));

		expect(lines.map((line) => line.options[0].amount?.unit)).toEqual(['lžičky', 'g', undefined]);
	});

	it('keeps an ingredient with alternatives as its own line with every option', () => {
		const lines = ingredientLines(recipe('Rozpusťte @máslo{1%lžíce}/@sádlo{} a přidejte @máslo{1%lžíce}.'));

		expect(lines.map((line) => line.options.map((option) => option.name))).toEqual([
			['máslo', 'sádlo'],
			['máslo']
		]);
	});

	it('keeps an optional use apart from a required one', () => {
		const lines = ingredientLines(recipe('Přidejte @máslo{10%g} a podávejte s @?máslo{10%g}.'));

		expect(lines.map((line) => line.optional)).toEqual([false, true]);
	});
});

describe('choicesOf', () => {
	it('lists each ingredient with alternatives once, with every option', () => {
		const choices = choicesOf(recipe('Rozpusťte @máslo{1%lžíce}/@sádlo{}. Přidejte @máslo{1%lžíce}/@sádlo{} a @sůl{}.'));

		expect(choices.alternatives.map((options) => options.map((option) => option.name))).toEqual([
			['máslo', 'sádlo']
		]);
	});

	it('lists each optional ingredient once', () => {
		const choices = choicesOf(recipe('Podávejte s @?máslo|máslem{} a @?džem|džemem{}, nebo jen s @?máslo{}.'));

		expect(choices.optional).toEqual(['máslo', 'džem']);
	});

	it('lists nothing for a recipe without alternatives and optional ingredients', () => {
		expect(choicesOf(recipe('Přidejte @sůl{}.'))).toEqual({ alternatives: [], optional: [] });
	});
});

describe('scaleAmount', () => {
	it('multiplies both ends of an amount and keeps its unit', () => {
		expect(scaleAmount({ low: 2, high: 3, unit: 'ks' }, 1.5)).toEqual({ low: 3, high: 4.5, unit: 'ks' });
	});
});
