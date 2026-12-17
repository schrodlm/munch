import { resolve } from '$app/paths';
import { householdRecipeTitled, type Library } from '../household/library';
import { slugOf } from '../recipe/slug';

export function recipePath(library: Library, title: string): string | undefined {
	if (!library.recipes.has(title)) {
		return undefined;
	}
	const own = householdRecipeTitled(library, title);
	if (own !== undefined) {
		return householdRecipePath(own.id);
	}
	return resolve('/recepty/[slug]', { slug: slugOf(title) });
}

/** A household recipe has no page of its own built, so one page shows the recipe named in the address. */
export function householdRecipePath(id: string): string {
	return withQuery(resolve('/recepty/nas'), 'recept', id);
}

/** The editor with a household recipe, or with the text of a new one. */
export function editorPath(id: string | undefined): string {
	const path = resolve('/recepty/editor');
	return id === undefined ? path : withQuery(path, 'recept', id);
}

/** The editor with a copy of a seed recipe to start from. */
export function editorCopyPath(title: string): string {
	return withQuery(resolve('/recepty/editor'), 'podle', slugOf(title));
}

// The slash before '?' is written out: a static host answers the address without it by sending the browser on,
// and may drop what follows the '?'.
function withQuery(path: string, key: string, value: string): string {
	return `${path}/?${key}=${encodeURIComponent(value)}`;
}
