import { describe, expect, it } from 'vitest';
import type { Problem } from '../problem';
import { parseStep } from './step';

function read(text: string) {
	const problems: Problem[] = [];
	const pieces = parseStep(text, 7, problems);
	return { pieces, problems };
}

describe('parseStep', () => {
	it('returns plain text as one text piece', () => {
		expect(read('Vařte doměkka.').pieces).toEqual([{ kind: 'text', value: 'Vařte doměkka.' }]);
	});

	it('joins the lines of a step with a space', () => {
		expect(read('První řádek.\nDruhý řádek.').pieces).toEqual([
			{ kind: 'text', value: 'První řádek. Druhý řádek.' }
		]);
	});

	it('reads an ingredient with its catalogue name, shown form, amount and note', () => {
		const { pieces, problems } = read('Zalijte @cizrna|cizrnu{250%g}(sušená) vodou.');

		expect(problems).toEqual([]);
		expect(pieces).toEqual([
			{ kind: 'text', value: 'Zalijte ' },
			{
				kind: 'ingredient',
				options: [
					{
						target: 'ingredient',
						name: 'cizrna',
						shown: 'cizrnu',
						amount: { low: 250, high: 250, unit: 'g' },
						note: 'sušená'
					}
				],
				optional: false,
				reused: false
			},
			{ kind: 'text', value: ' vodou.' }
		]);
	});

	it('leaves the amount out of an ingredient written with empty braces', () => {
		const [piece] = read('@sůl{}').pieces;

		expect(piece).toMatchObject({ options: [{ name: 'sůl', amount: undefined }] });
	});

	it.each([
		['1/2', 0.5, 0.5],
		['1 1/2', 1.5, 1.5],
		['1.5', 1.5, 1.5],
		['1,5', 1.5, 1.5],
		['15-20', 15, 20],
		['15–20', 15, 20]
	])('reads the amount %s', (written, low, high) => {
		const [piece] = read(`@mouka{${written}%g}`).pieces;

		expect(piece).toMatchObject({ options: [{ amount: { low, high, unit: 'g' } }] });
	});

	it('marks an ingredient as optional after ? and as reused after &', () => {
		const { pieces } = read('@?máslo|máslem{} a @&voda|vodou{100%ml}');

		expect(pieces[0]).toMatchObject({ optional: true, reused: false });
		expect(pieces[2]).toMatchObject({ optional: false, reused: true });
	});

	it('reports a missing closing brace where it was expected and reads on', () => {
		const { pieces, problems } = read('Přidejte @cibule|cibuli{2%ks a @česnek{2%stroužky}.');

		expect(problems).toEqual([
			{ line: 7, column: 32, message: "expected '}' to close the amount of 'cibule'" }
		]);
		expect(pieces).toMatchObject([
			{ kind: 'text', value: 'Přidejte @cibule|cibuli{2%ks a ' },
			{ kind: 'ingredient', options: [{ name: 'česnek' }] },
			{ kind: 'text', value: '.' }
		]);
	});

	it('reports a note that is not closed', () => {
		expect(read('@cibule{1%ks}(nahrubo').problems).toEqual([
			{ line: 7, column: 22, message: "expected ')' to close the note of 'cibule'" }
		]);
	});

	it('reports an ingredient without a name', () => {
		expect(read('Přidejte @{2%ks}.').problems).toEqual([
			{ line: 7, column: 10, message: "an ingredient needs a name before '{'" }
		]);
	});

	it('reports an amount that is not a number', () => {
		expect(read('@sůl{trochu%g}').problems).toEqual([
			{
				line: 7,
				column: 6,
				message: "'trochu' is not an amount; write a number, a fraction such as 1/2, or a range such as 2-3"
			}
		]);
	});

	it('reports a range that runs from more to less', () => {
		expect(read('@vejce{3-2%ks}').problems).toEqual([
			{ line: 7, column: 8, message: "the range '3-2' runs from more to less" }
		]);
	});

	it('reports an amount of zero', () => {
		expect(read('@sůl{0%g}').problems).toEqual([
			{
				line: 7,
				column: 6,
				message: 'an amount must be above zero; leave the braces empty for "to taste"'
			}
		]);
	});

	it('counts the line of a problem inside a step of several lines', () => {
		expect(read('První řádek.\nDruhý @sůl{x%g}.').problems).toMatchObject([{ line: 8, column: 12 }]);
	});

	describe('alternatives', () => {
		it('gives an alternative with empty braces the amount of the first ingredient', () => {
			const [piece] = read('@žampiony|Žampiony{250%g}/@lesní houby{}').pieces;

			expect(piece).toMatchObject({
				options: [
					{ name: 'žampiony', amount: { low: 250, high: 250, unit: 'g' } },
					{ name: 'lesní houby', amount: { low: 250, high: 250, unit: 'g' } }
				]
			});
		});

		it('keeps the own amount and note of an alternative that has them', () => {
			const [piece] = read('@kapusta{15-20%ks}(vařená)/@hlávkové zelí{300%g}(vařené)').pieces;

			expect(piece).toMatchObject({
				options: [
					{ name: 'kapusta', note: 'vařená' },
					{ name: 'hlávkové zelí', amount: { low: 300, high: 300, unit: 'g' }, note: 'vařené' }
				]
			});
		});

		it('reports ? before an alternative', () => {
			expect(read('@máslo{1%lžíce}/@?sádlo{}').problems).toEqual([
				{
					line: 7,
					column: 17,
					message: "'?' and '&' belong before the first ingredient, not before the alternative 'sádlo'"
				}
			]);
		});

		it('leaves a slash that no ingredient follows as text', () => {
			expect(read('@máslo{}/olej').pieces).toMatchObject([
				{ kind: 'ingredient' },
				{ kind: 'text', value: '/olej' }
			]);
		});
	});

	describe('links to recipes', () => {
		it('reads a link to another recipe as an option that targets a recipe', () => {
			const [piece] = read('@[[Bramborová kaše]]|bramborovou kaši{2%porce}').pieces;

			expect(piece).toMatchObject({
				options: [
					{
						target: 'recipe',
						name: 'Bramborová kaše',
						shown: 'bramborovou kaši',
						amount: { low: 2, high: 2, unit: 'porce' }
					}
				]
			});
		});

		it('reports a linked recipe whose amount is not in servings', () => {
			expect(read('@[[Rýže]]{200%g}').problems).toEqual([
				{ line: 7, column: 11, message: "the linked recipe 'Rýže' needs an amount in 'porce'" }
			]);
		});

		it('lets a linked alternative with empty braces take the servings of the first link', () => {
			const { pieces, problems } = read('@[[Rýže]]{2%porce}/@[[Kuskus]]{}');

			expect(problems).toEqual([]);
			expect(pieces).toMatchObject([
				{ options: [{ name: 'Rýže' }, { name: 'Kuskus', amount: { low: 2, high: 2, unit: 'porce' } }] }
			]);
		});
	});

	describe('timers', () => {
		it('reads a timer with a range', () => {
			expect(read('Vařte ~{10-15%minut}.').pieces[1]).toEqual({
				kind: 'timer',
				amount: { low: 10, high: 15, unit: 'minut' }
			});
		});

		it('reports a timer without a unit', () => {
			expect(read('Vařte ~{10}.').problems).toEqual([
				{ line: 7, column: 9, message: "a timer needs a time and a unit, such as '~{10%minut}'" }
			]);
		});

		it('reports a timer whose time is not a number once', () => {
			expect(read('Vařte ~{dlouho%minut}.').problems).toMatchObject([{ line: 7, column: 9 }]);
		});

		it('leaves a tilde that no braces follow as text', () => {
			expect(read('Pečte na ~180 °C.').pieces).toEqual([{ kind: 'text', value: 'Pečte na ~180 °C.' }]);
		});
	});

	describe('standard Cooklang', () => {
		it('reads a one-word ingredient without braces', () => {
			expect(read('Přidejte @sůl a míchejte.').pieces).toMatchObject([
				{ kind: 'text', value: 'Přidejte ' },
				{ kind: 'ingredient', options: [{ name: 'sůl', amount: undefined }] },
				{ kind: 'text', value: ' a míchejte.' }
			]);
		});

		it('reports a link to a recipe written without braces', () => {
			expect(read('Podávejte s @[[Rýže]].').problems).toEqual([
				{
					line: 7,
					column: 13,
					message: "a link to a recipe needs braces with an amount, such as '@[[Rýže]]{2%porce}'"
				}
			]);
		});

		it('keeps only the name of cookware, as text', () => {
			expect(read('Dejte do #velký hrnec{} a na #pánev.').pieces).toEqual([
				{ kind: 'text', value: 'Dejte do velký hrnec a na pánev.' }
			]);
		});

		it('drops the name of a named timer', () => {
			expect(read('~vejce{3%minuty}').pieces).toEqual([
				{ kind: 'timer', amount: { low: 3, high: 3, unit: 'minuty' } }
			]);
		});

		it('drops a comment that runs to the end of the line', () => {
			expect(read('Vařte. -- poznámka autora\nPodávejte.').pieces).toEqual([
				{ kind: 'text', value: 'Vařte.  Podávejte.' }
			]);
		});

		it('leaves @, # and -- inside a word or a web address as text', () => {
			const text = 'Vařte 10--15 minut, viz https://example.org/@kuchar/recept#krok nebo a@example.org.';

			expect(read(text)).toEqual({ pieces: [{ kind: 'text', value: text }], problems: [] });
		});
	});
});
