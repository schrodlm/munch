import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseRecipe } from './parse';

const SEED_RECIPES = new URL('../../../../data/recipes/', import.meta.url);

const HEADER = '---\ntitle: Vejce\nrole: kompletní jídlo\nservings: 2\n---\n';

describe('parseRecipe', () => {
	it('returns the header fields and one step per run of lines', () => {
		const result = parseRecipe(`${HEADER}\nUvařte @vejce{4%ks}.\n\n\nOloupejte\na podávejte.\n`);

		expect(result).toMatchObject({
			ok: true,
			recipe: {
				title: 'Vejce',
				servings: 2,
				steps: [
					{ line: 7, pieces: [{ kind: 'text' }, { kind: 'ingredient' }, { kind: 'text' }] },
					{ line: 10, pieces: [{ kind: 'text', value: 'Oloupejte a podávejte.' }] }
				]
			}
		});
	});

	it('reads a file with Windows line ends', () => {
		expect(parseRecipe(`${HEADER}\nUvařte.\n`.replaceAll('\n', '\r\n'))).toMatchObject({ ok: true });
	});

	it('reports a file without a header', () => {
		expect(parseRecipe('Uvařte @vejce{4%ks}.')).toEqual({
			ok: false,
			problems: [
				{ line: 1, column: 1, message: "a recipe starts with a header between two lines of '---'" }
			]
		});
	});

	it('reports the problems of the header and of every step together, with lines of the file', () => {
		const result = parseRecipe(
			'---\ntitle: Vejce\nrole: dezert\nservings: 2\n---\n\nUvařte @vejce{4%ks.\n\nVařte ~{dlouho%minut}.\n'
		);

		expect(result).toMatchObject({
			ok: false,
			problems: [{ line: 3 }, { line: 7, column: 20 }, { line: 9, column: 9 }]
		});
	});

	it('reads a file that starts with a byte order mark', () => {
		expect(parseRecipe(`\uFEFF${HEADER}\nUvařte.\n`)).toMatchObject({ ok: true });
	});

	it('joins a letter and its separate accent, so that a name reads the same however it was saved', () => {
		const result = parseRecipe(`${HEADER}\nPřidejte @su\u030Al{}.\n`);

		expect(result).toMatchObject({
			recipe: { steps: [{ pieces: [{}, { options: [{ name: 'sůl' }] }, {}] }] }
		});
	});

	const seedRecipes = readdirSync(SEED_RECIPES).filter((file) => file.endsWith('.cook'));

	it.each(seedRecipes)('reads the seed recipe %s without a problem', (file) => {
		const result = parseRecipe(readFileSync(new URL(file, SEED_RECIPES), 'utf8'));

		if (!result.ok) {
			throw new Error(JSON.stringify(result.problems, null, 2));
		}
		expect(result.recipe.steps.length).toBeGreaterThan(0);
	});
});
