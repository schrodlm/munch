import { Decoration, EditorView, MatchDecorator, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';

// An ingredient with braces, an ingredient of one word, or a timer.
const MARKED = /@[?&]*[^@#~{}\n]*\{[^}\n]*\}|@[?&]*[\p{L}\p{N}]+|~[^@#~{}\n]*\{[^}\n]*\}/gu;

const ingredientMark = Decoration.mark({ class: 'cm-recipe-ingredient' });
const timerMark = Decoration.mark({ class: 'cm-recipe-timer' });

const decorator = new MatchDecorator({
	regexp: MARKED,
	decoration: (match) => (match[0].startsWith('~') ? timerMark : ingredientMark)
});

/** Sets ingredients and timers apart from the words around them. It marks what looks like one; the parser decides what is one. */
export const recipeHighlight = [
	ViewPlugin.fromClass(
		class {
			decorations: DecorationSet;

			constructor(view: EditorView) {
				this.decorations = decorator.createDeco(view);
			}

			update(update: ViewUpdate): void {
				this.decorations = decorator.updateDeco(update, this.decorations);
			}
		},
		{ decorations: (plugin) => plugin.decorations }
	),
	EditorView.baseTheme({
		'.cm-recipe-ingredient': { fontWeight: 'bold', color: '#0b6b2e' },
		'.cm-recipe-timer': { fontWeight: 'bold', color: '#7a4b00' }
	})
];
