import { expect, it } from 'vitest';
import { loadSeedData } from './files';

it('reads every seed recipe and the whole catalogue without a problem', () => {
	const result = loadSeedData();

	if (!result.ok) {
		const lines = result.problems.map(
			(problem) => `${problem.file}:${problem.line}:${problem.column} ${problem.message}`
		);
		throw new Error(`the seed data has problems:\n${lines.join('\n')}`);
	}
	expect(result.data.recipes.size).toBeGreaterThan(0);
	expect(result.data.catalogue.size).toBeGreaterThan(0);
});
