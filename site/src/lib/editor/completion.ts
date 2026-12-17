import type { Ingredient } from '../catalogue/catalogue';
import { slugOf } from '../recipe/slug';

const LONGEST_NAME = 40;
// None of these stands inside a name, so after one of them the cursor is no longer in the name.
const ENDS_NAME = /[{}|@#~()\n]/;
const WORD_CHARACTER = /[\p{L}\p{N}]/u;
const MOST_SUGGESTIONS = 30;

// The part of a line that is the name being typed after '@': where it starts and what is typed so far.
type NameQuery = {
	from: number;
	typed: string;
};

type Suggestion = {
	label: string;
	// Written in place of what was typed, up to the '{' that opens the amount.
	insert: string;
	detail: string;
};

/** Finds the name being typed at the end of `before`, the text of the line up to the cursor. */
export function nameQuery(before: string): NameQuery | undefined {
	const at = before.lastIndexOf('@');
	if (at === -1) {
		return undefined;
	}
	// Inside a word '@' is ordinary text, as in an e-mail address.
	if (at > 0 && WORD_CHARACTER.test(before[at - 1])) {
		return undefined;
	}
	let from = at + 1;
	while (before[from] === '?' || before[from] === '&') {
		from += 1;
	}
	const typed = before.slice(from);
	if (ENDS_NAME.test(typed) || typed.length > LONGEST_NAME) {
		return undefined;
	}
	return { from, typed };
}

/**
 * What can stand after '@' for what was typed: ingredients first, then recipes to link to.
 * Compared without accents, so that "cesnek" finds "česnek"; names that start with it come first.
 */
export function suggestions(
	typed: string,
	ingredients: Iterable<Ingredient>,
	recipeTitles: Iterable<string>
): Suggestion[] {
	const all: Suggestion[] = [];
	for (const ingredient of ingredients) {
		const units = [ingredient.measure, ...ingredient.per.keys()].join(', ');
		all.push({ label: ingredient.name, insert: `${ingredient.name}{`, detail: units });
	}
	for (const title of recipeTitles) {
		all.push({ label: title, insert: `[[${title}]]{`, detail: 'recept, v porcích' });
	}

	const wanted = slugOf(typed.replace(/^\[+/, ''));
	const starting: Suggestion[] = [];
	const containing: Suggestion[] = [];
	for (const each of all) {
		const label = slugOf(each.label);
		if (label.startsWith(wanted)) {
			starting.push(each);
		} else if (label.includes(wanted)) {
			containing.push(each);
		}
	}
	return [...starting, ...containing].slice(0, MOST_SUGGESTIONS);
}
