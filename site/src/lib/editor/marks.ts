import type { Problem } from '../problem';

// A stretch of the text an editor underlines, counted in characters from the start of the text.
export type Mark = {
	from: number;
	to: number;
	message: string;
	severity: 'error' | 'warning';
};

/** Where each problem and note sits in the text: from its column to the end of its line. */
export function marksOf(text: string, problems: Problem[], notes: Problem[]): Mark[] {
	const lines = text.split('\n');
	const marks: Mark[] = [];
	for (const problem of problems) {
		marks.push(markOf(lines, problem, 'error'));
	}
	for (const note of notes) {
		marks.push(markOf(lines, note, 'warning'));
	}
	return marks;
}

function markOf(lines: string[], problem: Problem, severity: Mark['severity']): Mark {
	// A problem may name a line past the end, as the parser reads the text without its last empty lines.
	const lineIndex = Math.min(Math.max(problem.line, 1), lines.length) - 1;
	let lineStart = 0;
	for (let index = 0; index < lineIndex; index += 1) {
		lineStart += lines[index].length + 1;
	}
	const lineLength = lines[lineIndex].length;
	const column = Math.min(Math.max(problem.column, 1) - 1, lineLength);
	return { from: lineStart + column, to: lineStart + lineLength, message: problem.message, severity };
}
