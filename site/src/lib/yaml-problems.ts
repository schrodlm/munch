import type { LineCounter, YAMLParseError } from 'yaml';
import type { Problem } from './problem';

/** Adds what the YAML library could not read as problems. `firstLine` is the line of the file on which the YAML text starts. */
export function reportYamlErrors(
	errors: YAMLParseError[],
	lineCounter: LineCounter,
	firstLine: number,
	problems: Problem[]
): void {
	for (const error of errors) {
		const start = lineCounter.linePos(error.pos[0]);
		// The library ends its message with a position counted inside the YAML text, not inside the file.
		const message = error.message.split(' at line ')[0];
		problems.push({ line: firstLine + start.line - 1, column: start.col, message });
	}
}
