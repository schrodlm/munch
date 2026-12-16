import { describe, expect, it } from 'vitest';
import { buildSeedData } from './build';

const VEGETABLES = 'cibule: {measure: g, unit: ks, per: {ks: 150}}';
const RICE = '---\ntitle: Rýže\nrole: příloha\nservings: 2\n---\n\nUvařte.\n';

describe('buildSeedData', () => {
	it('keys recipes by title and ingredients by name, with the section taken from the file name', () => {
		const result = buildSeedData(
			{ '/data/ingredients/zelenina.yaml': VEGETABLES },
			{ '/data/recipes/Rýže.cook': RICE }
		);

		if (!result.ok) {
			throw new Error(JSON.stringify(result.problems));
		}
		expect([...result.data.recipes.keys()]).toEqual(['Rýže']);
		expect(result.data.catalogue.get('cibule')).toMatchObject({ section: 'zelenina' });
	});

	it('reports a problem of a catalogue file with its file', () => {
		expect(buildSeedData({ '/data/ingredients/maso.yaml': 'slanina: 5' }, {})).toEqual({
			ok: false,
			problems: [
				{
					file: '/data/ingredients/maso.yaml',
					line: 1,
					column: 1,
					message: "'slanina': must be written as {measure: ..., unit: ...}"
				}
			]
		});
	});

	it('reports an ingredient that two sections hold', () => {
		const result = buildSeedData({ '/a/zelenina.yaml': VEGETABLES, '/a/ovoce.yaml': VEGETABLES }, {});

		expect(result).toMatchObject({
			ok: false,
			problems: [{ file: '/a/ovoce.yaml', message: "'cibule' is already in the section 'zelenina'" }]
		});
	});

	it('reports a recipe that cannot be parsed with its file', () => {
		const result = buildSeedData({}, { '/data/recipes/Nic.cook': 'bez hlavičky' });

		expect(result).toMatchObject({ ok: false, problems: [{ file: '/data/recipes/Nic.cook', line: 1 }] });
	});

	it('reports two recipe files with the same title', () => {
		const result = buildSeedData({}, { '/r/Rýže.cook': RICE, '/r/Rýže 2.cook': RICE });

		expect(result).toMatchObject({
			ok: false,
			problems: [
				{
					file: '/r/Rýže 2.cook',
					message: "the title 'Rýže' gives the same web address as 'Rýže' in /r/Rýže.cook"
				}
			]
		});
	});

	it('reports two titles that differ only in accents, as they give one web address', () => {
		const result = buildSeedData({}, { '/r/a.cook': RICE, '/r/b.cook': RICE.replace('Rýže', 'Ryze') });

		expect(result).toMatchObject({
			ok: false,
			problems: [{ file: '/r/b.cook', message: "the title 'Ryze' gives the same web address as 'Rýže' in /r/a.cook" }]
		});
	});

	it('reports a title with no letter or digit', () => {
		const result = buildSeedData({}, { '/r/a.cook': RICE.replace('Rýže', '"???"') });

		expect(result).toMatchObject({
			ok: false,
			problems: [{ message: "the title '???' has no letter or digit to make a web address from" }]
		});
	});

	it('checks a recipe against the catalogue and reports with the file of the recipe', () => {
		const result = buildSeedData(
			{ '/a/zelenina.yaml': VEGETABLES },
			{ '/r/Rýže.cook': RICE.replace('Uvařte.', 'Uvařte s @sůl{}.') }
		);

		expect(result).toEqual({
			ok: false,
			problems: [
				{ file: '/r/Rýže.cook', line: 7, column: 1, message: "'sůl' is not in the ingredient catalogue" }
			]
		});
	});
});
