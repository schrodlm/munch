import { describe, expect, it } from 'vitest';
import { emptyPlan } from '../plan/edit';
import type { IngredientOption } from '../recipe/recipe';
import { conflictLabel, optionLabel, shownName, slotLabel } from './labels';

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

describe('conflictLabel', () => {
	it('names the allergens, then the ingredients nothing is known about', () => {
		expect(conflictLabel({ allergens: ['mléko', 'lepek'], unknown: [] })).toBe('obsahuje: mléko, lepek');
		expect(conflictLabel({ allergens: ['mléko'], unknown: ['divoká rýže'] })).toBe(
			'obsahuje: mléko; alergeny neznáme u: divoká rýže'
		);
		expect(conflictLabel({ allergens: [], unknown: ['divoká rýže'] })).toBe(
			'alergeny neznáme u: divoká rýže'
		);
	});
});
