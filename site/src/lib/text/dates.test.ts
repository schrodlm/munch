import { describe, expect, it } from 'vitest';
import { dayLabel } from './dates';

describe('dayLabel', () => {
	it('names the weekday and the date of the start day', () => {
		expect(dayLabel('2026-12-21', 0)).toBe('po 21. 12.');
	});

	it('counts days across the end of a month and a year', () => {
		expect(dayLabel('2026-12-30', 3)).toBe('so 2. 1.');
	});

	it('counts days across the change to summer time', () => {
		expect(dayLabel('2027-03-27', 2)).toBe('po 29. 3.');
	});

	it('falls back to the number of the day when the start date cannot be read', () => {
		expect(dayLabel('', 1)).toBe('den 2');
	});
});
