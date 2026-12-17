import { describe, expect, it } from 'vitest';
import type { Ingredient } from '../catalogue/catalogue';
import { lineLabel } from './labels';
import type { ShoppingLine } from './list';

function ingredient(name: string): Ingredient {
	return { name, section: 'zelenina', measure: 'g', unit: 'g', per: new Map(), staple: false, allergens: [] };
}

function line(name: string, amount: number | undefined, pieces: number | undefined = undefined): ShoppingLine {
	return { ingredient: ingredient(name), amount, pieces, sources: [] };
}

describe('lineLabel', () => {
	it('writes the name with the amount in the shopping measure', () => {
		expect(lineLabel(line('mrkev', 330))).toBe('mrkev 330 g');
	});

	it('writes pieces and their weight for an ingredient bought by the piece', () => {
		expect(lineLabel(line('cibule', 600, 4))).toBe('cibule 4 ks (asi 600 g)');
	});

	it('writes the name alone for a line without an amount', () => {
		expect(lineLabel(line('kmín', undefined))).toBe('kmín');
	});
});
