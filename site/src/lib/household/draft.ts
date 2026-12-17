import type { SavedRecipe } from './library';

const TITLE_LINE = /^title:[ \t]*([^"'\n]+?)[ \t]*$/m;
const COPY_MARK = '(naše)';

export const NEW_RECIPE_TEXT = `---
title: Název receptu
role: hlavní jídlo
meal types: [oběd, večeře]
servings: 4
time: 30 min
---

Nakrájejte @cibule|cibuli{1%ks} a osmahněte ji na @olivový olej|oleji{}.

Přidejte další suroviny a vařte ~{20%minut}.
`;

/** The text of a recipe to start a household recipe from: the same recipe under a title of its own. */
export function copyOf(text: string): string {
	return text.replace(TITLE_LINE, (line, title: string) => `title: ${title} ${COPY_MARK}`);
}

/** The text the editor opens with: the stored recipe, else a copy of the seed recipe asked for, else a new recipe. */
export function startingText(stored: SavedRecipe | undefined, copied: string | undefined): string {
	if (stored !== undefined) {
		return stored.text;
	}
	return copied === undefined ? NEW_RECIPE_TEXT : copyOf(copied);
}

/** The household's recipes as they would be with the text being written: in place of the recipe with that id, or added last. */
export function withDraft(saved: SavedRecipe[], id: string, text: string): SavedRecipe[] {
	if (saved.some((each) => each.id === id)) {
		return saved.map((each) => (each.id === id ? { id, text } : each));
	}
	return [...saved, { id, text }];
}
