import { error } from '@sveltejs/kit';
import { recipeWithSlug } from '#lib/seed/seed.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const recipe = recipeWithSlug(params.slug);
	if (recipe === undefined) {
		error(404, 'Takový recept tu není.');
	}
	return { recipe };
};
