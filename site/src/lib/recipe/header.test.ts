import { describe, expect, it } from 'vitest';
import { parseHeader } from './header';
import type { Problem } from '../problem';

const REQUIRED = 'title: Rýže\nrole: příloha\nservings: 4';

function read(text: string) {
	const problems: Problem[] = [];
	const header = parseHeader(text, 2, problems);
	return { header, problems };
}

describe('parseHeader', () => {
	it('fills what a header may leave out with empty values', () => {
		expect(read(REQUIRED)).toEqual({
			header: {
				title: 'Rýže',
				role: 'příloha',
				servings: 4,
				mealTypes: [],
				timeMinutes: undefined,
				activeTimeMinutes: undefined,
				sides: [],
				needsSide: false,
				keepsForDays: undefined,
				storage: undefined,
				cuisine: undefined,
				note: undefined,
				source: undefined,
				sourceRevision: undefined,
				licence: undefined
			},
			problems: []
		});
	});

	it('reads every field of the format', () => {
		const { header, problems } = read(
			[
				'title: Chili con carne',
				'role: hlavní jídlo',
				'meal types: [oběd, večeře]',
				'servings: 4',
				'time: 2 h 40 min',
				'active time: 45 min',
				'sides: ["[[Rýže]]", "[[Bageta]]"]',
				'needs side: true',
				'keeps for: 3 dny',
				'storage: V lednici.',
				'cuisine: mexická',
				'note: Druhý den je lepší.',
				'source: https://example.org/chili',
				'source revision: 421546',
				'licence: CC BY-SA 4.0'
			].join('\n')
		);

		expect(problems).toEqual([]);
		expect(header).toEqual({
			title: 'Chili con carne',
			role: 'hlavní jídlo',
			mealTypes: ['oběd', 'večeře'],
			servings: 4,
			timeMinutes: 160,
			activeTimeMinutes: 45,
			sides: ['Rýže', 'Bageta'],
			needsSide: true,
			keepsForDays: 3,
			storage: 'V lednici.',
			cuisine: 'mexická',
			note: 'Druhý den je lepší.',
			source: 'https://example.org/chili',
			sourceRevision: 421546,
			licence: 'CC BY-SA 4.0'
		});
	});

	it('leaves alone a field it does not know', () => {
		expect(read(`${REQUIRED}\nyield: 12%ks`).problems).toEqual([]);
	});

	it('reports each required field that is missing, on the first line of the header', () => {
		expect(read('cuisine: česká')).toEqual({
			header: undefined,
			problems: [
				{ line: 2, column: 1, message: "the header needs 'title'" },
				{ line: 2, column: 1, message: "the header needs 'role'" },
				{ line: 2, column: 1, message: "the header needs 'servings'" }
			]
		});
	});

	it.each([
		['cuisine: česká\ntitle: Rýže\nservings: 4\nrole: dezert', "'role' must be one of: kompletní jídlo, hlavní jídlo, příloha, polévka"],
		['cuisine: česká\ntitle: Rýže\nrole: příloha\nservings: 0', "'servings' must be a number above zero"],
		['cuisine: česká\ntitle: Rýže\nrole: příloha\nservings: .inf', "'servings' must be a number above zero"],
		[`${REQUIRED}\nmeal types: [svačina]`, "'meal types' may hold only: snídaně, oběd, večeře"],
		[`${REQUIRED}\nmeal types: oběd`, "'meal types' must be a list, such as [a, b]"],
		[`${REQUIRED}\ntime: půl hodiny`, "'time' must look like '45 min' or '2 h 40 min'"],
		[`${REQUIRED}\nkeeps for: týden`, "'keeps for' must look like '1 den' or '3 dny'"],
		[`${REQUIRED}\nsides: [Rýže]`, `every entry of 'sides' must be written as "[[recipe name]]"`],
		[`${REQUIRED}\nsides: ["[[ ]]"]`, `every entry of 'sides' must be written as "[[recipe name]]"`],
		[`${REQUIRED}\nneeds side: ano`, "'needs side' must be true or false"],
		[`${REQUIRED}\nneeds side: true`, "the recipe needs a side but lists none in 'sides'"],
		[`${REQUIRED}\ncuisine: 5`, "'cuisine' must be text"]
	])('reports the last line of %j on that line', (header, message) => {
		expect(read(header).problems).toEqual([{ line: 5, column: 1, message }]);
	});

	it('reports YAML that cannot be read once, with its line in the file and no other position', () => {
		expect(read(`${REQUIRED}\nservings: 2`).problems).toEqual([
			{ line: 5, column: 1, message: 'Map keys must be unique' }
		]);
	});

	it('reports a reference to nothing instead of failing', () => {
		expect(read('title: *nic\nrole: příloha\nservings: 4').problems).toMatchObject([{ line: 2 }]);
	});
});
