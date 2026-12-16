import type { Problem } from '../problem';
import { parseHeader } from './header';
import type { Recipe, Step } from './recipe';
import { parseStep } from './step';

export type ParseResult = { ok: true; recipe: Recipe } | { ok: false; problems: Problem[] };

const HEADER_FENCE = '---';
const BYTE_ORDER_MARK = '\uFEFF';

/**
 * Reads the text of one recipe file. Checks how the recipe is written, not whether its
 * ingredients and linked recipes exist. Every problem is collected before giving up.
 */
export function parseRecipe(source: string): ParseResult {
	const problems: Problem[] = [];
	// Some editors save "ů" as "u" plus a separate ring; NFC joins them so that names compare equal.
	const text = source.replace(BYTE_ORDER_MARK, '').replaceAll('\r\n', '\n').normalize('NFC');
	const lines = text.split('\n');

	const headerEnd = lines[0] === HEADER_FENCE ? lines.indexOf(HEADER_FENCE, 1) : -1;
	if (headerEnd === -1) {
		problems.push({
			line: 1,
			column: 1,
			message: `a recipe starts with a header between two lines of '${HEADER_FENCE}'`
		});
		return { ok: false, problems };
	}

	// Lines count from 1: the header starts on line 2 and the steps on the line after the closing fence.
	const header = parseHeader(lines.slice(1, headerEnd).join('\n'), 2, problems);
	const steps = parseSteps(lines.slice(headerEnd + 1), headerEnd + 2, problems);

	if (header === undefined || problems.length > 0) {
		return { ok: false, problems };
	}
	return { ok: true, recipe: { ...header, steps } };
}

/** A step is a run of lines; an empty line ends it. */
function parseSteps(lines: string[], firstLine: number, problems: Problem[]): Step[] {
	const steps: Step[] = [];
	let index = 0;
	while (index < lines.length) {
		if (lines[index].trim() === '') {
			index += 1;
			continue;
		}
		const start = index;
		while (index < lines.length && lines[index].trim() !== '') {
			index += 1;
		}
		const stepLine = firstLine + start;
		const pieces = parseStep(lines.slice(start, index).join('\n'), stepLine, problems);
		if (pieces.length > 0) {
			steps.push({ line: stepLine, pieces });
		}
	}
	return steps;
}
