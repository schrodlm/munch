import { describe, expect, it } from 'vitest';
import type { Ingredient } from '../catalogue/catalogue';
import { nameQuery, suggestions } from './completion';

function ingredient(name: string, per: Record<string, number>): Ingredient {
	return { name, section: 'zelenina', measure: 'g', unit: 'g', per: new Map(Object.entries(per)), staple: false, allergens: [] };
}

const INGREDIENTS = [ingredient('macesy', { ks: 30 }), ingredient('česnek', { stroužky: 5 }), ingredient('cibule', {})];
const TITLES = ['Rýže', 'Smažené macesy'];

describe('nameQuery', () => {
	it('finds the name typed after "@"', () => {
		expect(nameQuery('Přidejte @čes')).toEqual({ from: 10, typed: 'čes' });
	});

	it('finds a name of several words', () => {
		expect(nameQuery('@olivový ol')).toEqual({ from: 1, typed: 'olivový ol' });
	});

	it('starts the name after the marks of an optional or reused ingredient', () => {
		expect(nameQuery('a @?&chor')).toEqual({ from: 5, typed: 'chor' });
	});

	it('finds an empty name right after "@"', () => {
		expect(nameQuery('Přidejte @')).toEqual({ from: 10, typed: '' });
	});

	it('finds the alternative after "/"', () => {
		expect(nameQuery('@rýže{200%g}/@kus')).toEqual({ from: 14, typed: 'kus' });
	});

	it('finds nothing once the amount has started', () => {
		expect(nameQuery('Přidejte @česnek{2')).toBeUndefined();
	});

	it('finds nothing after the shown form has started', () => {
		expect(nameQuery('@cibule|cibu')).toBeUndefined();
	});

	it('finds nothing in a line without "@" or with "@" inside a word', () => {
		expect(nameQuery('Přidejte česnek')).toBeUndefined();
		expect(nameQuery('napište na kuchar@example')).toBeUndefined();
	});

	it('finds nothing far behind an ingredient of one word', () => {
		expect(nameQuery('@cibule nakrájejte na jemno a osmahněte dozlatova na pánvi')).toBeUndefined();
	});
});

describe('suggestions', () => {
	it('offers ingredients and recipes that hold what was typed, those that start with it first', () => {
		expect(suggestions('mac', INGREDIENTS, TITLES).map((each) => each.label)).toEqual([
			'macesy',
			'Smažené macesy'
		]);
	});

	it('compares without accents and capitals', () => {
		expect(suggestions('CES', INGREDIENTS, TITLES).map((each) => each.label)).toEqual([
			'česnek',
			'macesy',
			'Smažené macesy'
		]);
	});

	it('writes an ingredient up to its amount and says which units it converts', () => {
		expect(suggestions('čes', INGREDIENTS, TITLES)[0]).toEqual({
			label: 'česnek',
			insert: 'česnek{',
			detail: 'g, stroužky'
		});
	});

	it('writes a recipe as a link', () => {
		expect(suggestions('rýž', INGREDIENTS, TITLES)).toEqual([
			{ label: 'Rýže', insert: '[[Rýže]]{', detail: 'recept, v porcích' }
		]);
	});

	it('offers recipes for a link that was started by hand', () => {
		expect(suggestions('[[rý', INGREDIENTS, TITLES).map((each) => each.label)).toEqual(['Rýže']);
	});

	it('offers everything for an empty name', () => {
		expect(suggestions('', INGREDIENTS, TITLES).map((each) => each.label)).toEqual([
			'macesy',
			'česnek',
			'cibule',
			'Rýže',
			'Smažené macesy'
		]);
	});
});
