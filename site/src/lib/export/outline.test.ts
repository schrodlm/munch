import { describe, expect, it } from 'vitest';
import type { Ingredient } from '../catalogue/catalogue';
import { addCooking, emptyPlan, setDays, setFeeds, setNotCooking, setNote, setPeople } from '../plan/edit';
import type { MealPlan } from '../plan/plan';
import type { ShoppingLine } from '../shopping/list';
import { mealPlanOutline, outlineText, shoppingOutline } from './outline';

function line(name: string, amount: number | undefined, pieces: number | undefined = undefined): ShoppingLine {
	const ingredient: Ingredient = {
		name,
		section: 'zelenina',
		measure: 'g',
		unit: 'g',
		per: new Map(),
		staple: false,
		allergens: []
	};
	return { ingredient, amount, pieces, sources: [] };
}

describe('shoppingOutline', () => {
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

		expect(outlineText(shoppingOutline(list, [], extras))).toBe(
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

		expect(outlineText(shoppingOutline(list, ticks, extras))).toBe(
			['ZELENINA', '- cibule 4 ks (asi 600 g)'].join('\n')
		);
	});
});

describe('mealPlanOutline', () => {
	const addressOf = (title: string) => (title === 'Kari' ? 'https://munch.example/kari' : undefined);

	function plan(): MealPlan {
		const plan = emptyPlan('2026-12-21');
		setDays(plan, 2);
		setPeople(plan, 2);
		return plan;
	}

	it('writes each day with what is cooked and for how many servings', () => {
		const twoDays = plan();
		addCooking(twoDays, 'Kari', { day: 0, mealType: 'oběd' });
		addCooking(twoDays, 'Rýže', { day: 0, mealType: 'oběd' });
		addCooking(twoDays, 'Kari', { day: 1, mealType: 'večeře' });

		expect(outlineText(mealPlanOutline(twoDays, addressOf))).toBe(
			[
				'PO 21. 12.',
				'- oběd: Kari (2 porce), Rýže (2 porce)',
				'',
				'ÚT 22. 12.',
				'- večeře: Kari (2 porce)'
			].join('\n')
		);
	});

	it('counts the servings of leftovers into the cooking and marks the later slot as leftovers', () => {
		const twoDays = plan();
		const curry = addCooking(twoDays, 'Kari', { day: 0, mealType: 'oběd' });
		setFeeds(curry, { day: 1, mealType: 'oběd' }, true);

		expect(outlineText(mealPlanOutline(twoDays, addressOf))).toBe(
			['PO 21. 12.', '- oběd: Kari (4 porce)', '', 'ÚT 22. 12.', '- oběd: Kari (zbytek)'].join('\n')
		);
	});

	it('writes a slot nobody cooks for with its note', () => {
		const twoDays = plan();
		setNotCooking(twoDays, { day: 0, mealType: 'oběd' }, true);
		setNotCooking(twoDays, { day: 0, mealType: 'večeře' }, true);
		setNote(twoDays, { day: 0, mealType: 'večeře' }, 'restaurace');

		expect(outlineText(mealPlanOutline(twoDays, addressOf))).toBe(
			['PO 21. 12.', '- oběd: nevaříme', '- večeře: nevaříme – restaurace'].join('\n')
		);
	});

	it('gives each item its day and a link to every recipe that exists', () => {
		const twoDays = plan();
		addCooking(twoDays, 'Kari', { day: 1, mealType: 'oběd' });
		addCooking(twoDays, 'Smazaný recept', { day: 1, mealType: 'oběd' });

		expect(mealPlanOutline(twoDays, addressOf).sections).toEqual([
			{
				heading: 'út 22. 12.',
				items: [
					{
						text: 'oběd: Kari (2 porce), Smazaný recept (2 porce)',
						date: '2026-12-22',
						note: '[Kari](https://munch.example/kari)'
					}
				]
			}
		]);
	});

	it('has no sections for a meal plan with nothing in it', () => {
		expect(mealPlanOutline(plan(), addressOf).sections).toEqual([]);
	});
});
