import { describe, expect, it } from 'vitest';
import { marksOf } from './marks';

const TEXT = 'první\ndruhý řádek\n\nčtvrtý';

describe('marksOf', () => {
	it('marks a problem from its column to the end of its line', () => {
		expect(marksOf(TEXT, [{ line: 2, column: 7, message: 'wrong' }], [])).toEqual([
			{ from: 12, to: 17, message: 'wrong', severity: 'error' }
		]);
	});

	it('marks a note as a warning, after the problems', () => {
		const marks = marksOf(
			TEXT,
			[{ line: 4, column: 1, message: 'wrong' }],
			[{ line: 1, column: 1, message: 'mind' }]
		);

		expect(marks).toEqual([
			{ from: 19, to: 25, message: 'wrong', severity: 'error' },
			{ from: 0, to: 5, message: 'mind', severity: 'warning' }
		]);
	});

	it('marks an empty line as an empty stretch', () => {
		expect(marksOf(TEXT, [{ line: 3, column: 1, message: 'wrong' }], [])).toMatchObject([
			{ from: 18, to: 18 }
		]);
	});

	it('keeps a problem past the end of the text or of its line inside the text', () => {
		const marks = marksOf(
			TEXT,
			[
				{ line: 9, column: 1, message: 'past the last line' },
				{ line: 1, column: 40, message: 'past the end of the line' }
			],
			[]
		);

		expect(marks).toMatchObject([
			{ from: 19, to: 25 },
			{ from: 5, to: 5 }
		]);
	});
});
