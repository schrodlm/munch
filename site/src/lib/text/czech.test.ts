import { describe, expect, it } from 'vitest';
import { formatAmount, formatNumber, wordedUnit } from './czech';

describe('wordedUnit', () => {
	it.each([
		[1, 'stroužek'],
		[2, 'stroužky'],
		[4, 'stroužky'],
		[5, 'stroužků'],
		[0.5, 'stroužku']
	])('gives for %s the form %s', (quantity, form) => {
		expect(wordedUnit('stroužky', quantity)).toBe(form);
	});

	it('gives the form for a few after a fraction of a unit without its own fraction form', () => {
		expect(wordedUnit('lžičky', 0.5)).toBe('lžičky');
	});

	it('leaves a unit it does not know as it is', () => {
		expect(wordedUnit('g', 250)).toBe('g');
	});
});

describe('formatNumber', () => {
	it.each([
		[3, '3'],
		[0.5, '1/2'],
		[2.5, '2 1/2'],
		[1 / 3, '1/3'],
		[1.75, '1 3/4'],
		[187.5, '188'],
		[0.35, '0,35'],
		[2.9999999, '3']
	])('writes %s as %s', (value, text) => {
		expect(formatNumber(value)).toBe(text);
	});
});

describe('formatAmount', () => {
	it('writes a single amount with its worded unit', () => {
		expect(formatAmount({ low: 5, high: 5, unit: 'lžíce' })).toBe('5 lžic');
	});

	it('writes a range with a dash and words the unit by its upper end', () => {
		expect(formatAmount({ low: 1, high: 2, unit: 'stroužky' })).toBe('1–2 stroužky');
	});

	it('words the unit by the number as it is written, not by the amount behind it', () => {
		expect(formatAmount({ low: 10.5, high: 10.5, unit: 'lžíce' })).toBe('11 lžic');
		expect(formatAmount({ low: 0.999, high: 0.999, unit: 'stroužky' })).toBe('1 stroužek');
	});

	it('writes an amount without a unit as the number alone', () => {
		expect(formatAmount({ low: 2, high: 2, unit: '' })).toBe('2');
	});
});
