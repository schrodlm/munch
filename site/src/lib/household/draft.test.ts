import { describe, expect, it } from 'vitest';
import { parseRecipe } from '../recipe/parse';
import { copyOf, NEW_RECIPE_TEXT, startingText, withDraft } from './draft';

describe('NEW_RECIPE_TEXT', () => {
	it('reads as a recipe', () => {
		expect(parseRecipe(NEW_RECIPE_TEXT).ok).toBe(true);
	});
});

describe('copyOf', () => {
	it('marks the title as the household own and leaves the rest as it is', () => {
		expect(copyOf('---\ntitle: Šakšuka\nrole: polévka\n---\n\nVařte.\n')).toBe(
			'---\ntitle: Šakšuka (naše)\nrole: polévka\n---\n\nVařte.\n'
		);
	});

	it('leaves a title written in quotes alone, as the mark would land outside them', () => {
		const text = '---\ntitle: "Kuře: na paprice"\n---\n';

		expect(copyOf(text)).toBe(text);
	});
});

describe('startingText', () => {
	it('is the stored recipe when there is one, whatever else was asked for', () => {
		expect(startingText({ id: '1', text: 'stored' }, 'title: Rýže')).toBe('stored');
	});

	it('is a copy of the seed recipe when nothing is stored', () => {
		expect(startingText(undefined, 'title: Rýže')).toBe('title: Rýže (naše)');
	});

	it('is a new recipe otherwise', () => {
		expect(startingText(undefined, undefined)).toBe(NEW_RECIPE_TEXT);
	});
});

describe('withDraft', () => {
	const saved = [
		{ id: '1', text: 'first' },
		{ id: '2', text: 'second' }
	];

	it('puts the text in place of the recipe with that id', () => {
		expect(withDraft(saved, '1', 'changed')).toEqual([
			{ id: '1', text: 'changed' },
			{ id: '2', text: 'second' }
		]);
	});

	it('adds the text last when no recipe has that id', () => {
		expect(withDraft(saved, '3', 'new').map((each) => each.id)).toEqual(['1', '2', '3']);
	});
});
