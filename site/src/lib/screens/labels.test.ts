import { describe, expect, it } from 'vitest';
import type { Ingredient } from '../catalogue/catalogue';
import { emptyPlan } from '../plan/edit';
import type { ShoppingLine } from '../shopping/list';
import type { IngredientOption } from '../recipe/recipe';
import { lineLabel, optionLabel, shoppingListText, shownName, slotLabel } from './labels';

function ingredient(name: string): Ingredient {
	return { name, section: 'zelenina', measure: 'g', unit: 'g', per: new Map(), staple: false };
}

function line(name: string, amount: number | undefined, pieces: number | undefined = undefined): ShoppingLine {
	return { ingredient: ingredient(name), amount, pieces, sources: [] };
}

describe('slotLabel', () => {
	it('names the day and the meal type of a slot', () => {
		expect(slotLabel(emptyPlan('2026-12-21'), { day: 1, mealType: 'večeře' })).toBe('út 22. 12. – večeře');
	});
});

const onion: IngredientOption = {
	target: 'ingredient',
	name: 'cibule',
	shown: 'cibuli',
	amount: { low: 2, high: 2, unit: 'ks' },
	note: 'nahrubo'
};
const salt: IngredientOption = {
	target: 'ingredient',
	name: 'sůl',
	shown: undefined,
	amount: undefined,
	note: undefined
};

describe('optionLabel', () => {
	it('writes the scaled amount, the name and the note', () => {
		expect(optionLabel(onion, 1.5)).toBe('3 ks cibule (nahrubo)');
	});

	it('writes the name alone for an ingredient to taste', () => {
		expect(optionLabel(salt, 2)).toBe('sůl');
	});
});

describe('shownName', () => {
	it('gives the shown form, or the name when the recipe gives none', () => {
		expect(shownName(onion, false)).toBe('cibuli');
		expect(shownName(salt, false)).toBe('sůl');
	});

	it('starts with a capital letter when the ingredient opens a step', () => {
		expect(shownName(onion, true)).toBe('Cibuli');
	});
});

describe('lineLabel', () => {
	it('writes the name with the amount in the shopping measure', () => {
		expect(lineLabel(line('mrkev', 330))).toBe('mrkev 330 g');
	});

	it('writes pieces and their weight for an ingredient bought by the piece', () => {
		expect(lineLabel(line('cibule', 600, 4))).toBe('cibule 4 ks (asi 600 g)');
	});

	it('writes the name alone for a line without an amount', () => {
		expect(lineLabel(line('kmín', undefined))).toBe('kmín');
	});
});

describe('shoppingListText', () => {
	const list = {
		sections: [
			{ section: 'zelenina', lines: [line('mrkev', 330), line('cibule', 600, 4)] },
			{ section: 'mléčné', lines: [line('máslo', 30)] }
		],
		usuallyAtHome: [line('sůl', undefined)],
		missingRecipes: []
	};

	it('lists what is still to buy under each section, the hand-added items last', () => {
		const extras = [{ id: '1', text: 'toaletní papír', ticked: false }];

		expect(shoppingListText(list, [], extras)).toBe(
			[
				'ZELENINA',
				'- mrkev 330 g',
				'- cibule 4 ks (asi 600 g)',
				'',
				'MLÉČNÉ',
				'- máslo 30 g',
				'',
				'TYPICKY DOMA',
				'- sůl',
				'',
				'DALŠÍ',
				'- toaletní papír'
			].join('\n')
		);
	});

	it('leaves out what is ticked off, and a section with nothing left', () => {
		const extras = [{ id: '1', text: 'toaletní papír', ticked: true }];

		const ticks = [
			{ name: 'máslo', amount: 30 },
			{ name: 'sůl', amount: undefined },
			{ name: 'mrkev', amount: 330 }
		];

		expect(shoppingListText(list, ticks, extras)).toBe(
			['ZELENINA', '- cibule 4 ks (asi 600 g)'].join('\n')
		);
	});
});
