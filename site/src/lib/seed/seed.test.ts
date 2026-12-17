import { expect, it } from 'vitest';
import { recipeTextWithSlug } from './seed';

it('gives the text a seed recipe was written as, found by its web address', () => {
	expect(recipeTextWithSlug('ryze')).toContain('title: Rýže\n');
});

it('gives nothing for a web address no seed recipe has', () => {
	expect(recipeTextWithSlug('neni')).toBeUndefined();
});
