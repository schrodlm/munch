import { describe, expect, it } from 'vitest';
import { pickedLimit, pickedMinutes, timeLimitLabel } from './timeLimits';

describe('timeLimitLabel', () => {
	it('words no limit, a limit on offer and any other number of minutes', () => {
		expect(timeLimitLabel(undefined)).toBe('bez omezení');
		expect(timeLimitLabel(0)).toBe('nevaříme, jíme zbytky');
		expect(timeLimitLabel(45)).toBe('do 45 min');
	});
});

describe('pickedMinutes', () => {
	it('reads no choice and a number of minutes, zero included', () => {
		expect(pickedMinutes('')).toBeUndefined();
		expect(pickedMinutes('0')).toBe(0);
	});
});

describe('pickedLimit', () => {
	it('reads no choice, no limit and a number of minutes, zero included', () => {
		expect(pickedLimit('')).toBeUndefined();
		expect(pickedLimit('unlimited')).toBe('unlimited');
		expect(pickedLimit('0')).toBe(0);
		expect(pickedLimit('30')).toBe(30);
	});
});
