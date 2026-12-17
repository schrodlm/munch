import { buildSeedData, type SeedResult } from './build';

// Vite puts the text of every matching file into the built code, keyed by its path.
const catalogueTexts: Record<string, string> = import.meta.glob(
	'../../../../data/ingredients/*.yaml',
	{ query: '?raw', import: 'default', eager: true }
);
const recipeTexts: Record<string, string> = import.meta.glob('../../../../data/recipes/*.cook', {
	query: '?raw',
	import: 'default',
	eager: true
});

export function loadSeedData(): SeedResult {
	return buildSeedData(catalogueTexts, recipeTexts);
}

export function seedRecipeTexts(): string[] {
	return Object.values(recipeTexts);
}
