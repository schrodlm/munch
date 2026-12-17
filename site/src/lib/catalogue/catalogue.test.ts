import { describe, expect, it } from 'vitest';
import type { Problem } from '../problem';
import { convertsToMeasure, parseCatalogueSection, toMeasure } from './catalogue';

function read(text: string) {
	const problems: Problem[] = [];
	const ingredients = parseCatalogueSection(text, 'zelenina', problems);
	return { ingredients, problems };
}

describe('parseCatalogueSection', () => {
	it('reads an ingredient with every field and gives it the section of its file', () => {
		expect(read('cibule: {measure: g, unit: ks, per: {ks: 150, lžíce: 10}, staple: true}')).toEqual({
			ingredients: [
				{
					name: 'cibule',
					section: 'zelenina',
					measure: 'g',
					unit: 'ks',
					per: new Map([
						['ks', 150],
						['lžíce', 10]
					]),
					staple: true,
					allergens: []
				}
			],
			problems: []
		});
	});

	it('takes an ingredient without per and staple as bought in its own unit and not a staple', () => {
		expect(read('mrkev: {measure: g, unit: g}').ingredients).toEqual([
			{ name: 'mrkev', section: 'zelenina', measure: 'g', unit: 'g', per: new Map(), staple: false, allergens: [] }
		]);
	});

	it.each([
		['cibule: 5', "'cibule': must be written as {measure: ..., unit: ...}"],
		['cibule: {measure: kg, unit: kg}', "'cibule': 'measure' must be one of: g, ml, ks"],
		['cibule: {measure: g}', "'cibule': 'unit' must be text"],
		['cibule: {measure: g, unit: ks}', "'cibule': 'per' must say how much one 'ks' is in g"],
		[
			'cibule: {measure: g, unit: ks, per: {ks: 0}}',
			"'cibule': 'per' gives 'ks' an amount that is not a number above zero"
		],
		['cibule: {measure: g, unit: g, per: 150}', "'cibule': 'per' must be written as {unit: amount}"],
		['cibule: {measure: g, unit: g, staple: ano}', "'cibule': 'staple' must be true or false"],
		[
			'cibule: {measure: g, unit: g, sekce: zelenina}',
			"'cibule': has the unknown field 'sekce'; known fields are measure, unit, per, staple, allergens"
		]
	])('reports %s on the line of the ingredient and leaves it out', (line, message) => {
		expect(read(`mrkev: {measure: g, unit: g}\n${line}`)).toMatchObject({
			ingredients: [{ name: 'mrkev' }],
			problems: [{ line: 2, column: 1, message }]
		});
	});

	it.each([
		['123: {measure: g, unit: g}', 'an ingredient needs a name written as text'],
		['"": {measure: g, unit: g}', 'an ingredient needs a name written as text'],
		[
			'cibule: {measure: g, unit: g, per: {g: 5}}',
			"'cibule': 'per' may not say how much one g is, as it is the measure itself"
		]
	])('reports %s on the line of the ingredient', (line, message) => {
		expect(read(`mrkev: {measure: g, unit: g}\n${line}`).problems).toEqual([
			{ line: 2, column: 1, message }
		]);
	});

	it('reports a reference to nothing inside an ingredient instead of failing', () => {
		expect(read('cibule: {measure: g, unit: g, per: *nic}').problems).toMatchObject([{ line: 1 }]);
	});

	it('reads an empty file as a section without ingredients', () => {
		expect(read('# zatím nic\n')).toEqual({ ingredients: [], problems: [] });
	});

	it('joins a letter and its separate accent, so that a name matches however the file was saved', () => {
		expect(read('ru\u030Aže: {measure: g, unit: g}').ingredients).toMatchObject([{ name: 'růže' }]);
	});

	it('reports a file that is not a list of named ingredients', () => {
		expect(read('- cibule\n- mrkev').problems).toEqual([
			{ line: 1, column: 1, message: 'a catalogue file is a list of "name: {fields}"' }
		]);
	});

	it('reports YAML that cannot be read with its line and without a second position', () => {
		expect(read('mrkev: {measure: g, unit: g}\nmrkev: {measure: g, unit: g}').problems).toEqual([
			{ line: 2, column: 1, message: 'Map keys must be unique' }
		]);
	});
});

describe('convertsToMeasure', () => {
	const onion = read('cibule: {measure: g, unit: ks, per: {ks: 150}}').ingredients[0];

	it('converts the measure itself and a unit listed in per', () => {
		expect(convertsToMeasure(onion, 'g')).toBe(true);
		expect(convertsToMeasure(onion, 'ks')).toBe(true);
	});

	it('does not convert a unit missing from per', () => {
		expect(convertsToMeasure(onion, 'lžíce')).toBe(false);
	});
});

describe('toMeasure', () => {
	const onion = read('cibule: {measure: g, unit: ks, per: {ks: 150}}').ingredients[0];

	it('keeps an amount already written in the measure', () => {
		expect(toMeasure(onion, 300, 'g')).toBe(300);
	});

	it('multiplies an amount in a unit listed in per', () => {
		expect(toMeasure(onion, 2, 'ks')).toBe(300);
	});

	it('gives nothing for a unit missing from per', () => {
		expect(toMeasure(onion, 2, 'lžíce')).toBeUndefined();
	});
});

describe('the allergens of an ingredient', () => {
	it('are read as written, and are none when the field is left out', () => {
		const { ingredients } = read(
			'máslo: {measure: g, unit: g, allergens: [mléko]}\nmrkev: {measure: g, unit: g}'
		);

		expect(ingredients.map((each) => each.allergens)).toEqual([['mléko'], []]);
	});

	it('are reported when one of them is not on the list of allergens', () => {
		const { ingredients, problems } = read('máslo: {measure: g, unit: g, allergens: [laktóza]}');

		expect(ingredients).toEqual([]);
		expect(problems[0].message).toContain("'allergens' names 'laktóza'");
	});

	it('are reported when they are not written as a list', () => {
		const { problems } = read('máslo: {measure: g, unit: g, allergens: mléko}');

		expect(problems[0].message).toBe("'máslo': 'allergens' must be a list");
	});
});
