<script lang="ts">
	import {
		autocompletion,
		type Completion,
		type CompletionContext,
		type CompletionResult
	} from '@codemirror/autocomplete';
	import { lintGutter, setDiagnostics } from '@codemirror/lint';
	import { basicSetup, EditorView } from 'codemirror';
	import { onMount } from 'svelte';
	import type { Ingredient } from '#lib/catalogue/catalogue.ts';
	import { nameQuery, suggestions } from './completion.ts';
	import { recipeHighlight } from './highlight.ts';
	import type { Mark } from './marks.ts';

	type Props = {
		// The text the editor starts with; later changes come only from typing.
		initialText: string;
		marks: Mark[];
		ingredients: Ingredient[];
		recipeTitles: string[];
		onchange: (text: string) => void;
	};

	let { initialText, marks, ingredients, recipeTitles, onchange }: Props = $props();

	let host: HTMLDivElement;
	// Raw, because the editor keeps its own state and must not be wrapped in Svelte's.
	let view = $state.raw<EditorView | undefined>(undefined);

	function complete(context: CompletionContext): CompletionResult | null {
		const line = context.state.doc.lineAt(context.pos);
		const query = nameQuery(line.text.slice(0, context.pos - line.from));
		if (query === undefined) {
			return null;
		}
		return {
			from: line.from + query.from,
			// The list is already narrowed and ordered without accents, which the editor's own filter cannot do.
			filter: false,
			options: suggestions(query.typed, ingredients, recipeTitles).map((each) => ({
				label: each.label,
				detail: each.detail,
				apply: (target: EditorView, completion: Completion, from: number, to: number) =>
					insertWithBraces(target, each.insert, from, to)
			}))
		};
	}

	/** Writes the name with both braces and leaves the cursor between them, where the amount goes. */
	function insertWithBraces(target: EditorView, opening: string, from: number, to: number): void {
		target.dispatch({
			changes: { from, to, insert: `${opening}}` },
			selection: { anchor: from + opening.length }
		});
	}

	// The editor draws into the page itself, which exists only in a browser.
	onMount(() => {
		const created = new EditorView({
			parent: host,
			doc: initialText,
			extensions: [
				basicSetup,
				EditorView.lineWrapping,
				autocompletion({ override: [complete] }),
				lintGutter(),
				recipeHighlight,
				EditorView.updateListener.of((update) => {
					if (update.docChanged) {
						onchange(update.state.doc.toString());
					}
				})
			]
		});
		view = created;
		return () => created.destroy();
	});

	$effect(() => {
		if (view === undefined) {
			return;
		}
		const length = view.state.doc.length;
		// The marks are computed a moment after the text, so one may reach past a text that just got shorter.
		const diagnostics = marks.map((mark) => ({
			from: Math.min(mark.from, length),
			to: Math.min(mark.to, length),
			severity: mark.severity,
			message: mark.message
		}));
		view.dispatch(setDiagnostics(view.state, diagnostics));
	});
</script>

<div class="editor" bind:this={host}></div>

<style>
	.editor {
		border: 1px solid;
	}

	.editor :global(.cm-editor) {
		min-height: 18rem;
	}
</style>
